# Deployment Guide for Netlify

## Environment Variables Required

When deploying to Netlify, you **must** set these environment variables in the Netlify dashboard:

### Steps to Configure Environment Variables:

1. Go to [Netlify Dashboard](https://app.netlify.com)
2. Select your site: `gilded-macaron-dd97ca`
3. Navigate to **Site settings** → **Environment variables**
4. Click **Add a variable** and add each of the following:

```bash
VITE_AUTH_DOMAIN=dev-jc5zxsh00ctpvauz.us.auth0.com
VITE_AUTH_CLIENT_ID=f2rXAex98KqPepYbt64PiOXhTUN8yxhx
VITE_AUTH_AUDIENCE=https://wallet.test.canton.palladiumlabs.org
VITE_AUTH_REDIRECT_URI=https://gilded-macaron-dd97ca.netlify.app/
VITE_WALLET_URL=https://wallet.test.canton.palladiumlabs.org
VITE_PARTY_HINT=palladium-wallet-1
VITE_VALIDATOR_API_URL=https://wallet.test.canton.palladiumlabs.org/api/validator/v0
```

5. Save the variables
6. Go to **Deploys** and click **Trigger deploy** → **Deploy site**

## Auth0 Configuration

You also need to configure Auth0 to allow your Netlify URL:

1. Go to [Auth0 Dashboard](https://manage.auth0.com)
2. Navigate to **Applications** → Your App
3. Add these URLs:

**Allowed Callback URLs:**
```
https://gilded-macaron-dd97ca.netlify.app/
```

**Allowed Logout URLs:**
```
https://gilded-macaron-dd97ca.netlify.app/
```

**Allowed Web Origins:**
```
https://gilded-macaron-dd97ca.netlify.app
```

4. Save the changes

## Build Settings

The `netlify.toml` file is already configured with:
- Build command: `npm run build`
- Publish directory: `dist`
- SPA redirect rules (for React Router support)

## Deploy Methods

### Option 1: Manual Deploy (Drag & Drop)
1. Run `npm run build` locally
2. Drag the `dist` folder to Netlify's deploy area

### Option 2: Git Integration (Recommended)
1. Connect your GitHub repository to Netlify
2. Netlify will auto-deploy on every push to main branch

## Troubleshooting

If you see `DNS_PROBE_FINISHED_NXDOMAIN` or "undefined" errors:
- Check that all environment variables are set in Netlify
- Redeploy the site after adding variables
- Variables must start with `VITE_` to be exposed to the client
