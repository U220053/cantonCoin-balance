import { useAuth0 } from '@auth0/auth0-react'
import { useState, useEffect } from 'react'
import './App.css'
import TransactionHistory from './components/TransactionHistory'

interface WalletInfo {
  partyId: string;
  balance: string;
}

function App() {
  const { user, isAuthenticated, isLoading, loginWithRedirect, logout, getAccessTokenSilently } = useAuth0();
  const [walletInfo, setWalletInfo] = useState<WalletInfo | null>(null);
  const [loadingBalance, setLoadingBalance] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [accessToken, setAccessToken] = useState<string | null>(null);

  const WALLET_URL = import.meta.env.VITE_WALLET_URL;
  const PARTY_HINT = import.meta.env.VITE_PARTY_HINT;
  const VALIDATOR_API_URL = import.meta.env.VITE_VALIDATOR_API_URL;

  // Fetch wallet info when authenticated
  useEffect(() => {
    if (isAuthenticated) {
      fetchWalletInfo();
    }
  }, [isAuthenticated]);

  const fetchWalletInfo = async () => {
    setLoadingBalance(true);
    setError(null);

    try {
      // Get Auth0 access token
      const token = await getAccessTokenSilently();
      setAccessToken(token);

      console.log('Auth0 Token:', token);
      console.log('User:', user);

      // Call Canton validator API to get balance
      const balanceUrl = `${VALIDATOR_API_URL}/wallet/balance`;
      console.log('Calling Balance API:', balanceUrl);

      const balanceResponse = await fetch(balanceUrl, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });

      console.log('Balance API Response Status:', balanceResponse.status);

      if (!balanceResponse.ok) {
        const errorText = await balanceResponse.text();
        console.error('Balance API Error:', errorText);
        throw new Error(`Balance API returned ${balanceResponse.status}: ${errorText}`);
      }

      const balanceData = await balanceResponse.json();
      console.log('Balance Data:', balanceData);
      console.log('Full Balance Response:', JSON.stringify(balanceData, null, 2));

      // Extract balance from response
      let balance = 'No balance found';
      let partyId = `${PARTY_HINT}::${user?.sub || 'unknown'}`;

      // Parse balance response - Canton Network format
      if (balanceData.effective_unlocked_qty !== undefined) {
        // Parse the string and convert to number
        const unlockedBalance = parseFloat(balanceData.effective_unlocked_qty);
        balance = `${unlockedBalance.toFixed(2)} CC`;

        // Also show locked balance if it exists
        if (balanceData.effective_locked_qty !== undefined) {
          const lockedBalance = parseFloat(balanceData.effective_locked_qty);
          if (lockedBalance > 0) {
            balance += ` (${lockedBalance.toFixed(2)} CC locked)`;
          }
        }
      } else if (balanceData.effective !== undefined) {
        // If there's an 'effective' field, use it
        balance = `${balanceData.effective} CC`;
      } else if (balanceData.total !== undefined) {
        // Or if there's a 'total' field
        balance = `${balanceData.total} CC`;
      } else if (balanceData.balance !== undefined) {
        // Or direct balance field
        balance = `${balanceData.balance} CC`;
      } else if (balanceData.amount !== undefined) {
        // Or amount field
        balance = `${balanceData.amount} CC`;
      } else if (typeof balanceData === 'number') {
        // Or if the response is just a number
        balance = `${balanceData} CC`;
      } else if (typeof balanceData === 'object') {
        // Log all keys to help debug
        console.log('Available keys in balance response:', Object.keys(balanceData));
        balance = 'Balance format unknown - check console';
      }

      // Try to get party ID from user-status endpoint
      try {
        const statusUrl = `${VALIDATOR_API_URL}/wallet/user-status`;
        const statusResponse = await fetch(statusUrl, {
          method: 'GET',
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json',
          },
        });

        if (statusResponse.ok) {
          const statusData = await statusResponse.json();
          console.log('User Status Data:', statusData);
          partyId = statusData.party || statusData.partyId || partyId;
        }
      } catch (err) {
        console.log('Could not fetch user status, using default party ID');
      }

      setWalletInfo({
        partyId: partyId,
        balance: balance
      });

    } catch (err) {
      const errorMsg = err instanceof Error ? err.message : 'Failed to fetch wallet info';
      setError(errorMsg);
      console.error('Error fetching wallet info:', err);

      // Show partial info even if API fails
      setWalletInfo({
        partyId: `${PARTY_HINT}::${user?.sub || 'unknown'}`,
        balance: 'Unable to load balance - check console for details'
      });
    } finally {
      setLoadingBalance(false);
    }
  };

  const handleLogin = () => {
    loginWithRedirect();
  };

  const handleLogout = () => {
    logout({ logoutParams: { returnTo: window.location.origin } });
    setWalletInfo(null);
  };

  if (isLoading) {
    return (
      <div className="app">
        <div className="loading">Loading Canton Network...</div>
      </div>
    );
  }

  return (
    <div className="app">
      <header className="app-header">
        <h1>🪙 Canton Network Wallet</h1>
        <p>Connected to Palladium Labs Testnet</p>
      </header>

      <main className="app-main">
        {!isAuthenticated ? (
          <div className="login-section">
            <h2>Connect to Canton Network</h2>
            <p>Login with Auth0 to view your Canton Coin balance on testnet</p>

            <button
              onClick={handleLogin}
              className="btn btn-primary"
            >
              🔐 Login with Auth0
            </button>

            {error && (
              <div className="error-box">
                <p><strong>Error:</strong> {error}</p>
              </div>
            )}

            <div className="info-box">
              <h3>ℹ️ About This App</h3>
              <p>This app connects to:</p>
              <ul>
                <li><strong>Auth0 Domain:</strong> dev-jc5zxsh00ctpvauz.us.auth0.com</li>
                <li><strong>Canton Testnet:</strong> wallet.test.canton.palladiumlabs.org</li>
                <li><strong>Party Hint:</strong> {PARTY_HINT}</li>
              </ul>
            </div>
          </div>
        ) : (
          <div className="user-section">
            <div className="user-card">
              <h2>✅ Connected to Testnet</h2>

              <div className="user-info">
                <div className="info-row">
                  <span className="label">User:</span>
                  <span className="value">{user?.name || user?.email || 'Unknown'}</span>
                </div>

                <div className="info-row">
                  <span className="label">Email:</span>
                  <span className="value">{user?.email || 'Not provided'}</span>
                </div>

                <div className="info-row">
                  <span className="label">Auth0 ID:</span>
                  <span className="value party-id">{user?.sub}</span>
                </div>

                {walletInfo && (
                  <div className="info-row">
                    <span className="label">Canton Party ID:</span>
                    <span className="value party-id">{walletInfo.partyId}</span>
                  </div>
                )}
              </div>

              <div className="balance-info">
                <h3>💰 Canton Coin Balance</h3>
                {loadingBalance ? (
                  <p className="balance-placeholder">Loading...</p>
                ) : walletInfo ? (
                  <>
                    <p className="balance-placeholder">{walletInfo.balance}</p>
                    <p className="hint">
                      View full wallet at:<br />
                      <a
                        href={WALLET_URL}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="wallet-link"
                      >
                        {WALLET_URL} →
                      </a>
                    </p>
                  </>
                ) : (
                  <p className="balance-placeholder">Click refresh to load balance</p>
                )}
                <button
                  onClick={fetchWalletInfo}
                  className="btn btn-secondary"
                  disabled={loadingBalance}
                  style={{ marginTop: '1rem' }}
                >
                  {loadingBalance ? 'Loading...' : '🔄 Refresh Balance'}
                </button>
              </div>

              <button
                onClick={handleLogout}
                className="btn btn-secondary"
              >
                🚪 Logout
              </button>
            </div>

            {accessToken && (
              <TransactionHistory
                token={accessToken}
                validatorApiUrl={VALIDATOR_API_URL}
              />
            )}
          </div>
        )}
      </main>

      <footer className="app-footer">
        <p>
          🌐 <strong>Testnet Configuration:</strong>
        </p>
        <ul className="setup-steps">
          <li>Auth0: dev-jc5zxsh00ctpvauz.us.auth0.com</li>
          <li>Wallet: {WALLET_URL}</li>
          <li>Party Hint: {PARTY_HINT}</li>
        </ul>
        <p style={{ marginTop: '1rem', fontSize: '0.875rem', color: '#6b7280' }}>
          To query actual balance, you need to connect to your Canton validator API
        </p>
      </footer>
    </div>
  )
}

export default App
