# BudgyBudg 💰

**A simple personal finance tracker that helps you manage your money and save for your dreams.**

🌐 **Live Demo:** https://budgybudg.onrender.com/

## About the Project

BudgyBudg is a web-based expense and income tracking application. It allows users to create an account, manage their transactions, monitor their monthly financial activity, and track their savings progress toward personal goals.

The application is designed to make personal finance management simple and accessible.

## Features

### 1. User Authentication
- Create a new account.
- Log in and log out securely.
- Passwords are hashed using bcrypt.
- Session-based authentication.
- User-specific financial data.

### 2. Transaction Management
- Add income and expense transactions.
- Edit existing transactions.
- Delete transactions.
- Assign descriptions, categories, amounts, and dates.
- Search transactions by description.
- Filter transactions by category.

### 3. Financial Dashboard
- View total monthly income.
- View total monthly expenses.
- Monitor remaining monthly balance.
- See a summary of financial activity.

### 4. Dreams Savings Feature
- Add multiple dreams with individual names and estimated costs.
- Combine all dreams into one overall savings goal.
- Choose a percentage of income to save.
- Automatically calculate savings based on recorded income transactions.
- View total dream cost, total saved, remaining amount, and overall progress.
- Track progress through a combined progress bar.
- Save dreams and savings preferences separately for each user.

## Technologies Used

**Frontend**
- HTML5
- CSS3
- JavaScript

**Backend**
- Node.js
- Express.js
- REST API

**Data Storage and Authentication**
- JSON file-based storage
- bcrypt for password hashing
- express-session for session management

## Project Structure

```text
BudgyBudg/
│
├── data/
│   ├── transactions.json
│   ├── users.json
│   └── savingoal.json
│
├── public/
│   ├── index.html
│   ├── app.js
│   └── style.css
│
├── server.js
├── package.json
└── README.md
```

## Getting Started

### Prerequisites
- Node.js (version 20 or later)
- npm
- Git

### Installation

1. Clone the repository:

```bash
git clone https://github.com/CullenOisin/BudgyBudg.git
```

2. Navigate to the project directory:

```bash
cd BudgyBudg
```

3. Install dependencies:

```bash
npm install
```

4. Start the application:

```bash
npm start
```

5. Open your browser:

```text
http://localhost:5000
```

If port 5000 is already in use, you can use another port without changing the source code:

```bash
PORT=3000 npm start
```

Then open `http://localhost:3000`.

## Data Storage

BudgyBudg uses local JSON files to store application data. No MongoDB installation is required.

- `transactions.json` stores transaction records.
- `users.json` stores registered user information and password hashes.
- `savingoal.json` stores user-specific Dreams and savings preferences.

These files may be created or populated as users interact with the application. They should not be used to store real sensitive financial information in a public repository.

## Future Improvements

Possible future enhancements include:
- More detailed spending analytics.
- Data visualization and financial reports.
- Improved data storage and deployment security.
- Additional budgeting and savings tools.

## Contributors

- Sahar Hassanabadi
- Oisin Cullen

---

**BudgyBudg: Track your money. Reach your dreams.**
