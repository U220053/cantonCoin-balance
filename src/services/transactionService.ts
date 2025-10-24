export interface Transaction {
  id: string;
  type: 'send' | 'receive' | 'lock' | 'unlock';
  amount: string;
  timestamp: string;
  status: 'completed' | 'pending' | 'failed';
  counterparty?: string;
  description?: string;
}

export interface TransactionHistoryResponse {
  transactions: Transaction[];
  total: number;
  page: number;
  pageSize: number;
}

/**
 * Fetch transaction history from Canton Network validator API
 * @param token - Auth0 access token
 * @param validatorApiUrl - Canton validator API base URL
 * @param page - Page number for pagination (default: 1)
 * @param pageSize - Number of transactions per page (default: 10)
 */
export async function fetchTransactionHistory(
  token: string,
  validatorApiUrl: string,
  page: number = 1,
  pageSize: number = 10
): Promise<TransactionHistoryResponse> {
  try {
    // Try to fetch transactions using GET method
    // Note: Canton Network wallet APIs may not expose transaction history directly
    const transactionsUrl = `${validatorApiUrl}/wallet/transactions`;
    console.log('Calling Transactions API (GET):', transactionsUrl);

    const response = await fetch(transactionsUrl, {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
    });

    console.log('Transactions API Response Status:', response.status);

    if (!response.ok) {
      const errorText = await response.text();
      console.error('Transactions API Error:', errorText);

      // Provide more helpful error messages
      if (response.status === 404) {
        throw new Error('Transaction history endpoint not available in this Canton validator API');
      } else if (response.status === 405) {
        throw new Error('Transaction history retrieval not supported by this endpoint');
      }

      throw new Error(`Transactions API returned ${response.status}: ${errorText}`);
    }

    const data = await response.json();
    console.log('Transactions Data:', data);

    // Parse the response based on Canton Network API format
    return parseTransactionResponse(data, page, pageSize);
  } catch (err) {
    console.error('Error fetching transaction history:', err);
    throw err;
  }
}

/**
 * Parse transaction response from Canton Network API
 * Handles different response formats
 */
function parseTransactionResponse(
  data: any,
  page: number,
  pageSize: number
): TransactionHistoryResponse {
  // If the API returns transactions directly
  if (Array.isArray(data)) {
    return {
      transactions: data.map(parseTransaction),
      total: data.length,
      page,
      pageSize,
    };
  }

  // If the API returns an object with transactions array
  if (data.transactions && Array.isArray(data.transactions)) {
    return {
      transactions: data.transactions.map(parseTransaction),
      total: data.total || data.transactions.length,
      page: data.page || page,
      pageSize: data.pageSize || pageSize,
    };
  }

  // If the API returns items or results
  if (data.items && Array.isArray(data.items)) {
    return {
      transactions: data.items.map(parseTransaction),
      total: data.total || data.items.length,
      page: data.page || page,
      pageSize: data.pageSize || pageSize,
    };
  }

  // If no transactions found, return empty array
  console.warn('Unexpected transaction response format:', data);
  return {
    transactions: [],
    total: 0,
    page,
    pageSize,
  };
}

/**
 * Parse individual transaction from Canton Network format
 */
function parseTransaction(txData: any): Transaction {
  // Extract transaction details based on Canton Network format
  const id = txData.id || txData.transaction_id || txData.txId || generateTxId();
  const type = determineTransactionType(txData);
  const amount = parseAmount(txData);
  const timestamp = parseTimestamp(txData);
  const status = parseStatus(txData);
  const counterparty = txData.counterparty || txData.to || txData.from || undefined;
  const description = txData.description || txData.memo || generateDescription(type, amount);

  return {
    id,
    type,
    amount,
    timestamp,
    status,
    counterparty,
    description,
  };
}

/**
 * Determine transaction type from Canton Network transaction data
 */
function determineTransactionType(txData: any): Transaction['type'] {
  if (txData.type) {
    const typeStr = txData.type.toLowerCase();
    if (typeStr.includes('send') || typeStr.includes('transfer_out')) return 'send';
    if (typeStr.includes('receive') || typeStr.includes('transfer_in')) return 'receive';
    if (typeStr.includes('lock')) return 'lock';
    if (typeStr.includes('unlock')) return 'unlock';
  }

  // Infer type from amount sign
  if (txData.amount) {
    const amount = parseFloat(txData.amount);
    if (amount < 0) return 'send';
    if (amount > 0) return 'receive';
  }

  return 'send'; // Default
}

/**
 * Parse amount from various formats
 */
function parseAmount(txData: any): string {
  if (txData.amount !== undefined) {
    const amount = Math.abs(parseFloat(txData.amount));
    return `${amount.toFixed(2)} CC`;
  }

  if (txData.value !== undefined) {
    const amount = Math.abs(parseFloat(txData.value));
    return `${amount.toFixed(2)} CC`;
  }

  if (txData.quantity !== undefined) {
    const amount = Math.abs(parseFloat(txData.quantity));
    return `${amount.toFixed(2)} CC`;
  }

  return '0.00 CC';
}

/**
 * Parse timestamp from various formats
 */
function parseTimestamp(txData: any): string {
  if (txData.timestamp) {
    return new Date(txData.timestamp).toISOString();
  }

  if (txData.created_at) {
    return new Date(txData.created_at).toISOString();
  }

  if (txData.time) {
    return new Date(txData.time).toISOString();
  }

  if (txData.date) {
    return new Date(txData.date).toISOString();
  }

  return new Date().toISOString(); // Fallback to now
}

/**
 * Parse transaction status
 */
function parseStatus(txData: any): Transaction['status'] {
  if (txData.status) {
    const statusStr = txData.status.toLowerCase();
    if (statusStr.includes('complete') || statusStr.includes('success')) return 'completed';
    if (statusStr.includes('pending') || statusStr.includes('processing')) return 'pending';
    if (statusStr.includes('fail') || statusStr.includes('error')) return 'failed';
  }

  return 'completed'; // Default
}

/**
 * Generate a unique transaction ID
 */
function generateTxId(): string {
  return `tx_${Date.now()}_${Math.random().toString(36).substring(2, 11)}`;
}

/**
 * Generate a description based on transaction type and amount
 */
function generateDescription(type: Transaction['type'], amount: string): string {
  switch (type) {
    case 'send':
      return `Sent ${amount}`;
    case 'receive':
      return `Received ${amount}`;
    case 'lock':
      return `Locked ${amount}`;
    case 'unlock':
      return `Unlocked ${amount}`;
    default:
      return `Transaction of ${amount}`;
  }
}
