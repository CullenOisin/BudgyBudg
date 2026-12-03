# BudgyBudg 💰

**A personal finance tracker for managing income, expenses, and savings goals.**

🌐 **Live Demo:** https://budgybudg.onrender.com/

## About

BudgyBudg is a web application that helps users manage their personal finances. Users can create an account, record income and expenses, review their monthly financial summary, and set savings goals called **Dreams**.

The project was developed as a team web programming project using a JavaScript frontend and a Node.js/Express backend.

## Features

### User Accounts and Authentication
- Register a new account and log in or log out.
- Passwords are hashed with bcrypt before being stored.
- Authenticated sessions protect access to personal transactions and savings data.
- User-specific data is returned by the application's protected API routes.

### Transaction Management
- Add income and expense transactions.
- Edit and delete existing transactions.
- Record an amount, description, category, and date.
- Search transactions by description.
- Filter transactions by category.

### Financial Dashboard
- View the current month's income and expenses.
- See the net balance calculated from monthly income minus expenses.
- Review a summary of financial activity.

### Dreams Savings
- Create multiple savings goals, each with a name and target cost.
- Set the percentage of income to allocate to savings.
- Calculate savings from recorded income transactions.
- Combine individual Dreams into an overall savings target.
- View the total target, total saved, remaining amount, monthly savings, and overall progress.
- Display progress with a progress bar.
- Store each user's Dreams and savings preferences separately.

## Technologies

| Area | Technologies |
|---|---|
| Frontend | HTML5, CSS3, JavaScript |
| Backend | Node.js, Express.js |
| API | Express REST endpoints |
| Authentication | bcrypt, express-session |
| Data storage | JSON files |

## Project Structure

```text
BudgyBudg/
├── data/
│   ├── transactions.json
│   ├── users.json
│   └── savingoal.json
├── public/
│   ├── index.html
│   ├── app.js
│   └── style.css
├── server.js
├── package.json
└── README.md
```

The server creates the `data` directory and the JSON data files if they do not already exist.

## Getting Started

### Requirements
- Node.js 20 or later
- npm
- Git

### 1. Clone the repository

```bash
git clone https://github.com/CullenOisin/BudgyBudg.git
cd BudgyBudg
```

### 2. Install dependencies

```bash
npm install
```

### 3. Set the session secret

The server requires a `SESSION_SECRET` environment variable to sign session cookies. Generate a secure value in the terminal:

```bash
openssl rand -hex 32
```

Copy the generated value and set it in your terminal:

```bash
export SESSION_SECRET="paste-your-generated-value-here"
```

You need to set this variable in each new terminal session before starting the server. For deployment, add `SESSION_SECRET` to the hosting provider's environment variables. Do not commit the secret to GitHub.

### 4. Start the application

```bash
npm start
```

By default, the server listens on port **5000**. Open:

```text
http://localhost:5000
```

If port 5000 is already in use, select another port:

```bash
PORT=3000 npm start
```

Then open `http://localhost:3000`.

## Data Storage

BudgyBudg stores application data in local JSON files:

- `users.json` stores usernames, user IDs, and bcrypt password hashes.
- `transactions.json` stores income and expense records.
- `savingoal.json` stores Dreams and savings percentage settings by user ID.

The application does not require a separate database server. These JSON files are intended for this project and demonstration. They are not a substitute for a production-grade database or secure financial-data infrastructure. Do not put real personal or financial information in a public repository.

## Security Notes

- Passwords are hashed with bcrypt and are not stored as plain text.
- Protected API routes check the authenticated session before returning or changing user data.
- Transaction and Dreams inputs are validated on the server.
- Session cookies use `httpOnly` and `sameSite` settings, and the `secure` option is enabled in production.
- The session secret must be supplied through an environment variable and must not be committed to the repository.

## Possible Future Improvements

- Replace JSON file storage with a database.
- Use a persistent production session store.
- Add more detailed spending analytics and visual reports.
- Expand budgeting tools and savings insights.

## Contributors

- **Sahar Hassanabadi**
- **Oisin Cullen**

---

**BudgyBudg: Track your money. Reach your dreams.**
