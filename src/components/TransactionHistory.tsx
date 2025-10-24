import { useState, useEffect } from 'react';
import { fetchTransactionHistory, type Transaction } from '../services/transactionService';
import './TransactionHistory.css';

interface TransactionHistoryProps {
  token: string;
  validatorApiUrl: string;
}

export default function TransactionHistory({ token, validatorApiUrl }: TransactionHistoryProps) {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const [totalTransactions, setTotalTransactions] = useState(0);
  const pageSize = 10;

  useEffect(() => {
    loadTransactions();
  }, [page, token, validatorApiUrl]);

  const loadTransactions = async () => {
    setLoading(true);
    setError(null);

    try {
      const response = await fetchTransactionHistory(token, validatorApiUrl, page, pageSize);
      setTransactions(response.transactions);
      setTotalTransactions(response.total);
    } catch (err) {
      const errorMsg = err instanceof Error ? err.message : 'Failed to fetch transactions';
      setError(errorMsg);
      console.error('Error loading transactions:', err);

      // If API endpoint doesn't exist or isn't supported, show sample data for demonstration
      if (errorMsg.includes('404') || errorMsg.includes('405') ||
          errorMsg.includes('not available') || errorMsg.includes('not supported') ||
          errorMsg.includes('Not Found') || errorMsg.includes('Method Not Allowed')) {
        setError('Transaction history is not currently available from this Canton validator. Showing sample data for demonstration. To access full transaction history, use the Canton Ledger API directly.');
        setTransactions(generateSampleTransactions());
        setTotalTransactions(5);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleRefresh = () => {
    setPage(1);
    loadTransactions();
  };

  const handleNextPage = () => {
    if (page * pageSize < totalTransactions) {
      setPage(page + 1);
    }
  };

  const handlePrevPage = () => {
    if (page > 1) {
      setPage(page - 1);
    }
  };

  const formatDate = (timestamp: string) => {
    const date = new Date(timestamp);
    return date.toLocaleString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const getTransactionIcon = (type: Transaction['type']) => {
    switch (type) {
      case 'send':
        return '📤';
      case 'receive':
        return '📥';
      case 'lock':
        return '🔒';
      case 'unlock':
        return '🔓';
      default:
        return '💱';
    }
  };

  const getStatusClass = (status: Transaction['status']) => {
    switch (status) {
      case 'completed':
        return 'status-completed';
      case 'pending':
        return 'status-pending';
      case 'failed':
        return 'status-failed';
      default:
        return '';
    }
  };

  const totalPages = Math.ceil(totalTransactions / pageSize);

  return (
    <div className="transaction-history">
      <div className="transaction-header">
        <h3>📜 Transaction History</h3>
        <button
          onClick={handleRefresh}
          className="btn-refresh"
          disabled={loading}
        >
          {loading ? '⏳' : '🔄'} Refresh
        </button>
      </div>

      {error && (
        <div className="transaction-error">
          <p>{error}</p>
        </div>
      )}

      {loading ? (
        <div className="transaction-loading">
          <p>Loading transactions...</p>
        </div>
      ) : transactions.length === 0 ? (
        <div className="transaction-empty">
          <p>No transactions found</p>
          <p className="hint">Your transaction history will appear here once you make your first transaction</p>
        </div>
      ) : (
        <>
          <div className="transaction-list">
            {transactions.map((tx) => (
              <div key={tx.id} className="transaction-item">
                <div className="transaction-icon">
                  {getTransactionIcon(tx.type)}
                </div>
                <div className="transaction-details">
                  <div className="transaction-main">
                    <span className="transaction-description">{tx.description}</span>
                    <span className="transaction-amount">{tx.amount}</span>
                  </div>
                  <div className="transaction-meta">
                    <span className="transaction-date">{formatDate(tx.timestamp)}</span>
                    {tx.counterparty && (
                      <span className="transaction-counterparty" title={tx.counterparty}>
                        {tx.counterparty.substring(0, 20)}...
                      </span>
                    )}
                    <span className={`transaction-status ${getStatusClass(tx.status)}`}>
                      {tx.status}
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {totalPages > 1 && (
            <div className="transaction-pagination">
              <button
                onClick={handlePrevPage}
                disabled={page === 1}
                className="btn-pagination"
              >
                ← Previous
              </button>
              <span className="pagination-info">
                Page {page} of {totalPages}
              </span>
              <button
                onClick={handleNextPage}
                disabled={page >= totalPages}
                className="btn-pagination"
              >
                Next →
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}

/**
 * Generate sample transactions for demonstration when API is not available
 */
function generateSampleTransactions(): Transaction[] {
  const now = Date.now();
  return [
    {
      id: 'tx_sample_1',
      type: 'receive',
      amount: '100.00 CC',
      timestamp: new Date(now - 86400000).toISOString(), // 1 day ago
      status: 'completed',
      counterparty: 'palladium-wallet-1::auth0|123456',
      description: 'Received 100.00 CC',
    },
    {
      id: 'tx_sample_2',
      type: 'send',
      amount: '25.50 CC',
      timestamp: new Date(now - 172800000).toISOString(), // 2 days ago
      status: 'completed',
      counterparty: 'palladium-wallet-1::auth0|789012',
      description: 'Sent 25.50 CC',
    },
    {
      id: 'tx_sample_3',
      type: 'lock',
      amount: '50.00 CC',
      timestamp: new Date(now - 259200000).toISOString(), // 3 days ago
      status: 'completed',
      description: 'Locked 50.00 CC',
    },
    {
      id: 'tx_sample_4',
      type: 'receive',
      amount: '200.00 CC',
      timestamp: new Date(now - 345600000).toISOString(), // 4 days ago
      status: 'completed',
      counterparty: 'palladium-wallet-1::auth0|345678',
      description: 'Received 200.00 CC',
    },
    {
      id: 'tx_sample_5',
      type: 'unlock',
      amount: '30.00 CC',
      timestamp: new Date(now - 432000000).toISOString(), // 5 days ago
      status: 'completed',
      description: 'Unlocked 30.00 CC',
    },
  ];
}
