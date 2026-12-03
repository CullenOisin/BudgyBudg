// Load up libraries
const express = require('express');
const session = require('express-session');
const fs = require('fs');
const bcrypt = require('bcrypt');
const path = require('path');
const crypto = require('crypto');

const app = express();
const file = path.join(__dirname, 'data', 'transactions.json');
const usersFile = path.join(__dirname, 'data', 'users.json');
const savingsFile = path.join(__dirname, 'data', 'savingoal.json');
const SESSION_SECRET = process.env.SESSION_SECRET;

if (!SESSION_SECRET) {
  throw new Error('SESSION_SECRET environment variable is required.');
}

// Make sure the data folder and files exist (e.g. on a fresh deploy)
function ensureFile(filePath, initialContent) {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  if (!fs.existsSync(filePath)) {
    fs.writeFileSync(filePath, initialContent);
  }
}
ensureFile(file, '[]');
ensureFile(usersFile, '[]');
ensureFile(savingsFile, '{}');

// Render (and most hosts) sit behind a proxy that terminates HTTPS
app.set('trust proxy', 1);

app.use(express.json());

app.use(session({
  secret: SESSION_SECRET,
  resave: false,
  saveUninitialized: false,
  cookie: {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    maxAge: 1000 * 60 * 60 * 2 // 2 hours
  }
}));

app.use(express.static(path.join(__dirname, 'public')));

// Reads all the saved transactions
function read() {
  return JSON.parse(fs.readFileSync(file, 'utf8'));
}

// Saves transactions to the data file
function save(data) {
  fs.writeFileSync(file, JSON.stringify(data, null, 2));
}

function readUsers() {
  return JSON.parse(fs.readFileSync(usersFile, 'utf8'));
}

function saveUsers(users) {
  fs.writeFileSync(usersFile, JSON.stringify(users, null, 2));
}

function readSavings() {
  const data = JSON.parse(fs.readFileSync(savingsFile, 'utf8'));
  return data && typeof data === 'object' && !Array.isArray(data) ? data : {};
}

function saveSavings(data) {
  fs.writeFileSync(savingsFile, JSON.stringify(data, null, 2));
}

function getUserSavings(userId) {
  const savings = readSavings()[userId];

  return {
    dreams: Array.isArray(savings?.dreams) ? savings.dreams : [],
    savingsPercentage: Number.isFinite(Number(savings?.savingsPercentage))
      ? Number(savings.savingsPercentage)
      : 20
  };
}

function saveUserSavings(userId, userSavings) {
  const savings = readSavings();
  savings[userId] = userSavings;
  saveSavings(savings);
}

function calculateSavings(req, userSavings) {
  const month = new Date().toISOString().slice(0, 7);
  const userTransactions = read().filter(
    (item) => item.username === req.session.username
  );
  const incomeTransactions = userTransactions.filter(
    (item) =>
      item.type === 'income' &&
      Number.isFinite(Number(item.amount)) &&
      Number(item.amount) > 0
  );
  const totalIncome = incomeTransactions.reduce(
    (sum, item) => sum + Number(item.amount),
    0
  );
  const monthlyIncome = incomeTransactions
    .filter((item) => typeof item.date === 'string' && item.date.startsWith(month))
    .reduce((sum, item) => sum + Number(item.amount), 0);
  const totalCost = userSavings.dreams.reduce(
    (sum, dream) => sum + Number(dream.cost),
    0
  );
  const savingsPercentage = userSavings.savingsPercentage;
  const totalSaved = (totalIncome * savingsPercentage) / 100;
  const monthlySavings = (monthlyIncome * savingsPercentage) / 100;
  const progress =
    totalCost > 0 ? Math.min((totalSaved / totalCost) * 100, 100) : 0;

  return {
    dreams: userSavings.dreams,
    savingsPercentage,
    totalCost,
    totalSaved,
    monthlySavings,
    remaining: Math.max(totalCost - totalSaved, 0),
    progress
  };
}

// Strict check: YYYY-MM-DD and a real calendar date (rejects 2026-02-31)
function isValidDate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }
  const parsed = new Date(value);
  return (
    !Number.isNaN(parsed.getTime()) &&
    parsed.toISOString().slice(0, 10) === value
  );
}

function validateTransaction(body = {}) {
  const { type, amount, description, category, date } = body || {};

  if (
    !['income', 'expense'].includes(type) ||
    !Number.isFinite(Number(amount)) ||
    Number(amount) <= 0 ||
    typeof description !== 'string' ||
    !description.trim() ||
    description.trim().length > 200 ||
    typeof category !== 'string' ||
    !category.trim() ||
    category.trim().length > 50 ||
    !isValidDate(date)
  ) {
    return null;
  }

  return {
    type,
    amount: Number(amount),
    description: description.trim(),
    category: category.trim(),
    date
  };
}

function validateDream(body = {}) {
  const name = typeof body?.name === 'string' ? body.name.trim() : '';
  const cost = Number(body?.cost);

  if (!name || name.length > 80 || !Number.isFinite(cost) || cost <= 0) {
    return null;
  }

  return { name, cost };
}

function validateSavingsPercentage(value) {
  const percentage = Number(value);
  return Number.isFinite(percentage) && percentage >= 0 && percentage <= 100
    ? percentage
    : null;
}

function requireAuth(req, res, next) {
  if (!req.session.userId) {
    return res.status(401).json({
      error: 'Please log in to access this resource.'
    });
  }

  next();
}

// Register a new user
app.post('/api/register', async (req, res) => {
  try {
    const { username, password } = req.body || {};

    // Validate input
    if (
      typeof username !== 'string' ||
      typeof password !== 'string' ||
      !username ||
      !password
    ) {
      return res.status(400).json({
        error: 'Username and password are required.'
      });
    }

    const cleanUsername = username.trim().toLowerCase();

    if (cleanUsername.length < 3 || cleanUsername.length > 30) {
      return res.status(400).json({
        error: 'Username must be between 3 and 30 characters.'
      });
    }

    if (password.length < 8 || password.length > 128) {
      return res.status(400).json({
        error: 'Password must be between 8 and 128 characters.'
      });
    }

    // Check whether username already exists
    const users = readUsers();

    const existingUser = users.find((user) => user.username === cleanUsername);

    if (existingUser) {
      return res.status(409).json({
        error: 'This username is already taken.'
      });
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 12);

    const newUser = {
      id: crypto.randomUUID(),
      username: cleanUsername,
      password: hashedPassword
    };

    users.push(newUser);
    saveUsers(users);

    // Create session
    req.session.regenerate((err) => {
      if (err) {
        return res.status(500).json({
          error: 'Could not create session.'
        });
      }

      req.session.userId = newUser.id;
      req.session.username = newUser.username;

      req.session.save((err) => {
        if (err) {
          return res.status(500).json({
            error: 'Could not save session.'
          });
        }

        res.status(201).json({
          username: newUser.username
        });
      });
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({
      error: 'Registration failed.'
    });
  }
});

// Login an existing user
app.post('/api/login', async (req, res) => {
  try {
    const { username, password } = req.body || {};

    if (
      typeof username !== 'string' ||
      typeof password !== 'string' ||
      !username ||
      !password
    ) {
      return res.status(400).json({
        error: 'Username and password are required.'
      });
    }

    // Avoid running bcrypt on absurdly long input
    if (password.length > 128) {
      return res.status(401).json({
        error: 'Invalid username or password.'
      });
    }

    const cleanUsername = username.trim().toLowerCase();
    const users = readUsers();

    const user = users.find((u) => u.username === cleanUsername);

    if (!user) {
      return res.status(401).json({
        error: 'Invalid username or password.'
      });
    }

    const passwordMatches = await bcrypt.compare(password, user.password);

    if (!passwordMatches) {
      return res.status(401).json({
        error: 'Invalid username or password.'
      });
    }

    req.session.regenerate((err) => {
      if (err) {
        return res.status(500).json({
          error: 'Could not create session.'
        });
      }

      req.session.userId = user.id;
      req.session.username = user.username;

      req.session.save((err) => {
        if (err) {
          return res.status(500).json({
            error: 'Could not save session.'
          });
        }

        res.json({
          username: user.username
        });
      });
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({
      error: 'Login failed.'
    });
  }
});

// Logout the user
app.post('/api/logout', (req, res) => {
  req.session.destroy((err) => {
    if (err) {
      return res.status(500).json({
        error: 'Logout failed.'
      });
    }

    res.clearCookie('connect.sid');
    res.json({ message: 'Logged out successfully.' });
  });
});

// Return the current user
app.get('/api/me', (req, res) => {
  if (!req.session.userId) {
    return res.status(401).json({ error: 'Not logged in.' });
  }
  res.json({ username: req.session.username });
});

app.get('/api/transactions', requireAuth, (req, res) => {
  res.json(read().filter((item) => item.username === req.session.username));
});

app.post('/api/transactions', requireAuth, (req, res) => {
  const transactions = read();
  const transaction = validateTransaction(req.body);

  if (!transaction) {
    return res
      .status(400)
      .json({ error: 'Please enter valid transaction details.' });
  }

  const item = {
    ...transaction,
    id: crypto.randomUUID(),
    username: req.session.username
  };
  transactions.push(item);
  save(transactions);
  res.json(item);
});

app.put('/api/transactions/:id', requireAuth, (req, res) => {
  const transactions = read();

  const index = transactions.findIndex(
    (item) =>
      item.id === req.params.id && item.username === req.session.username
  );

  if (index === -1) {
    return res.status(404).json({ error: 'Transaction not found.' });
  }

  const transaction = validateTransaction(req.body);

  if (!transaction) {
    return res
      .status(400)
      .json({ error: 'Please enter valid transaction details.' });
  }

  transactions[index] = {
    ...transactions[index],
    ...transaction
  };

  save(transactions);
  res.json(transactions[index]);
});

app.delete('/api/transactions/:id', requireAuth, (req, res) => {
  const transactions = read();

  const index = transactions.findIndex(
    (item) =>
      item.id === req.params.id && item.username === req.session.username
  );

  if (index === -1) {
    return res.status(404).json({ error: 'Transaction not found.' });
  }

  transactions.splice(index, 1);
  save(transactions);

  res.json({ message: 'Transaction deleted successfully.' });
});

app.get('/api/summary', requireAuth, (req, res) => {
  const month = new Date().toISOString().slice(0, 7);
  const items = read().filter(
    (item) =>
      item.username === req.session.username &&
      typeof item.date === 'string' &&
      item.date.startsWith(month)
  );
  const income = items
    .filter((item) => item.type === 'income')
    .reduce((sum, item) => sum + Number(item.amount), 0);
  const expenses = items
    .filter((item) => item.type === 'expense')
    .reduce((sum, item) => sum + Number(item.amount), 0);
  res.json({ income, expenses, net: income - expenses });
});

app.get('/api/dreams', requireAuth, (req, res) => {
  const userSavings = getUserSavings(req.session.userId);
  res.json(calculateSavings(req, userSavings));
});

app.post('/api/dreams', requireAuth, (req, res) => {
  const dream = validateDream(req.body);

  if (!dream) {
    return res
      .status(400)
      .json({ error: 'Please enter a dream name and a positive cost.' });
  }

  const userSavings = getUserSavings(req.session.userId);
  userSavings.dreams.push({
    ...dream,
    id: crypto.randomUUID()
  });
  saveUserSavings(req.session.userId, userSavings);

  res.status(201).json(calculateSavings(req, userSavings));
});

app.delete('/api/dreams/:id', requireAuth, (req, res) => {
  const userSavings = getUserSavings(req.session.userId);
  const dreamIndex = userSavings.dreams.findIndex(
    (dream) => dream.id === req.params.id
  );

  if (dreamIndex === -1) {
    return res.status(404).json({ error: 'Dream not found.' });
  }

  userSavings.dreams.splice(dreamIndex, 1);
  saveUserSavings(req.session.userId, userSavings);

  res.json(calculateSavings(req, userSavings));
});

app.put('/api/dreams/settings', requireAuth, (req, res) => {
  const savingsPercentage = validateSavingsPercentage(
    req.body?.savingsPercentage
  );

  if (savingsPercentage === null) {
    return res
      .status(400)
      .json({ error: 'Savings percentage must be between 0 and 100.' });
  }

  const userSavings = getUserSavings(req.session.userId);
  userSavings.savingsPercentage = savingsPercentage;
  saveUserSavings(req.session.userId, userSavings);

  res.json(calculateSavings(req, userSavings));
});

// Catch malformed JSON bodies and other unexpected errors without crashing
app.use((err, req, res, next) => {
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ error: 'Invalid JSON in request body.' });
  }
  console.error(err);
  res.status(500).json({ error: 'Something went wrong.' });
});

// Startup for the webpage
const PORT = process.env.PORT || 5000;

app.listen(PORT, '0.0.0.0', () => {
  console.log(`Server is live at http://localhost:${PORT}`);
});