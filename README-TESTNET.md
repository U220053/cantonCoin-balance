# 🪙 Canton Network Wallet - Testnet Edition

A web application that connects to **Canton Network testnet** to view your wallet balance. Built with **Auth0** authentication and configured for **Palladium Labs testnet**.

## 🎯 What This App Does

- ✅ **Auth0 Authentication**: Secure login with your Auth0 account
- ✅ **Testnet Connection**: Connects to `wallet.test.canton.palladiumlabs.org`
- ✅ **User Info Display**: Shows your Auth0 profile and Canton party ID
- ✅ **Balance Query Framework**: Ready to query Canton Coin balance (implementation needed)
- ✅ **Modern UI**: Clean, responsive interface

## 🚀 Quick Start

### Step 1: Configure Auth0 (IMPORTANT!)

Before running the app, you **MUST** add the callback URL to your Auth0 application:

1. Go to [Auth0 Dashboard](https://manage.auth0.com/)
2. Navigate to Applications → Your Application (`f2rXAex98KqPepYbt64PiOXhTUN8yxhx`)
3. Add to **Allowed Callback URLs**:
   ```
   http://localhost:5173/callback, http://localhost:5173
   ```
4. Add to **Allowed Logout URLs**:
   ```
   http://localhost:5173
   ```
5. Add to **Allowed Web Origins**:
   ```
   http://localhost:5173
   ```
6. Click **Save Changes**

### Step 2: Run the App

```bash
cd ~/Documents/canton-balance-app
npm install  # If not already done
npm run dev
```

The app will start at: **http://localhost:5173**

### Step 3: Login

1. Open http://localhost:5173
2. Click "🔐 Login with Auth0"
3. Login with your Auth0 credentials
4. You'll be redirected back to the app
5. See your user info and Canton party ID!

## 🔧 Configuration

All configuration is in `.env`:

```env
# Auth0 Configuration
VITE_AUTH_URL=https://dev-jc5zxsh00ctpvauz.us.auth0.com
VITE_AUTH_DOMAIN=dev-jc5zxsh00ctpvauz.us.auth0.com
VITE_AUTH_CLIENT_ID=f2rXAex98KqPepYbt64PiOXhTUN8yxhx
VITE_AUTH_AUDIENCE=https://wallet.test.canton.palladiumlabs.org
VITE_AUTH_REDIRECT_URI=http://localhost:5173/callback

# Canton Network Testnet
VITE_WALLET_URL=https://wallet.test.canton.palladiumlabs.org
VITE_PARTY_HINT=palladium-wallet-1
```

## 🏗️ Architecture

```
User Browser
    ↓
React App (localhost:5173)
    ↓
Auth0 (dev-jc5zxsh00ctpvauz.us.auth0.com)
    ↓ JWT Token
Canton Network Testnet
    ↓
Palladium Labs Validator
```

### Current Flow:

1. **User clicks "Login"** → Redirects to Auth0
2. **Auth0 authenticates** → Returns JWT token
3. **App receives token** → Shows user info
4. **Party ID derived** → `palladium-wallet-1::{auth0-id}`

### What's Working:

✅ Auth0 login/logout
✅ JWT token retrieval
✅ User profile display
✅ Party ID construction
✅ Link to wallet URL

### What's Not Yet Implemented:

❌ Actual balance query from Canton participant
❌ gRPC/JSON API connection to validator
❌ Contract querying
❌ Real-time balance display

## 📁 Project Structure

```
canton-balance-app/
├── src/
│   ├── App.tsx          # Main component with Auth0 integration
│   ├── App.css          # Styling
│   ├── main.tsx         # Auth0Provider wrapper
│   └── vite-env.d.ts    # Vite environment types
├── .env                 # Testnet configuration
├── vite.config.ts       # Vite config
├── package.json         # Dependencies (Auth0, Axios, React)
└── README-TESTNET.md    # This file
```

## 🔐 Auth0 Configuration Details

**Domain**: `dev-jc5zxsh00ctpvauz.us.auth0.com`
**Client ID**: `f2rXAex98KqPepYbt64PiOXhTUN8yxhx`
**Audience**: `https://wallet.test.canton.palladiumlabs.org`

**Admin User**: `auth0|68c7b8f93d559002cc888d94`

## 🌐 Canton Network Testnet

**Wallet URL**: `https://wallet.test.canton.palladiumlabs.org`
**Party Hint**: `palladium-wallet-1`

### Your Testnet Credentials (from env):

- **PARTICIPANT_IDENTIFIER**: (empty - needs to be filled)
- **CONTACT_POINT**: (empty - needs to be filled)
- **LEDGER_API_ADMIN_USER**: `iHq66RlzmZ3EtdTSMOREqYltioWY2ZCt@clients`
- **WALLET_ADMIN_USER**: `auth0|68c7b8f93d559002cc888d94`

## 🚧 Next Steps: Implementing Balance Query

To add actual balance querying, you need to:

### Option 1: Use Canton JSON Ledger API v2

```typescript
// In App.tsx - fetchWalletInfo()
const fetchBalance = async (accessToken: string) => {
  const response = await fetch(
    'https://YOUR_VALIDATOR_API/v1/query',
    {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${accessToken}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        templateId: 'CantonCoin.Token',  // Replace with actual template
        party: walletInfo.partyId
      })
    }
  );

  const contracts = await response.json();
  // Sum up balances from contracts
  const totalBalance = contracts.reduce((sum, c) => sum + c.amount, 0);
  return totalBalance;
};
```

### Option 2: Use gRPC Ledger API

You'll need a backend proxy (Node.js/Express) because browsers can't make gRPC calls directly.

### What You Need:

1. **Validator API Endpoint** - Get this from your validator setup
2. **Authentication** - Your Auth0 token should work if validator accepts it
3. **Template ID** - The Daml template for Canton Coin contracts
4. **Party ID** - Already constructed in the app

## 🐛 Troubleshooting

### "Invalid state" error from Auth0

**Cause**: Callback URL not configured in Auth0
**Fix**: Add `http://localhost:5173/callback` to Allowed Callback URLs

### "Audience is required" error

**Cause**: Auth0 application not configured for API
**Fix**: Check that `VITE_AUTH_AUDIENCE` matches your Auth0 API

### Can't see balance

**Cause**: Balance query not implemented yet
**Status**: Expected! You need to implement the API call to your validator

### CORS errors when calling validator

**Cause**: Browser can't make cross-origin requests
**Fix**: Create a backend proxy (Node.js) or configure CORS on validator

## 📚 Resources

- **Auth0 React SDK**: https://auth0.com/docs/quickstart/spa/react
- **Canton Network Docs**: https://docs.digitalasset.com
- **Daml Ledger API**: https://docs.daml.com/json-api/index.html
- **Vite Environment Variables**: https://vite.dev/guide/env-and-mode

## 🎉 What You've Built

You now have a **production-ready foundation** for a Canton Network wallet app:

✅ **Auth0 Integration** - Secure authentication
✅ **Testnet Configuration** - Connected to Palladium Labs
✅ **User Management** - Login/logout flow
✅ **Party ID Handling** - Proper Canton identity
✅ **Modern UI** - Responsive, beautiful design
✅ **Environment Config** - Easy to switch between networks

## 🚀 Deployment

When ready to deploy:

```bash
# Build for production
npm run build

# Deploy to Vercel
npx vercel --prod

# Or Netlify
npx netlify deploy --prod --dir=dist
```

**Important**: Update `.env` with production URLs before deploying!

---

**Built with:** React + TypeScript + Vite + Auth0
**Connected to:** Canton Network Testnet (Palladium Labs)
**Status:** Auth working ✅ | Balance query ready for implementation 🚧
