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
  pageSize: number = 10,
  beginAfterId?: string
): Promise<TransactionHistoryResponse> {
  try {
    // Canton Network uses POST /v0/wallet/transactions with specific parameters
    const transactionsUrl = `${validatorApiUrl}/wallet/transactions`;
    console.log('Calling Canton Transactions API (POST):', transactionsUrl);

    // Canton API uses page_size (snake_case) and cursor-based pagination
    const requestBody: any = {
      page_size: pageSize,
    };

    // Add cursor for pagination if provided
    if (beginAfterId) {
      requestBody.begin_after_id = beginAfterId;
    }

    console.log('Request body:', JSON.stringify(requestBody, null, 2));

    const response = await fetch(transactionsUrl, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(requestBody),
    });

    console.log('Transactions API Response Status:', response.status);

    if (!response.ok) {
      const errorText = await response.text();
      console.error('Transactions API Error:', errorText);

      if (response.status === 404) {
        throw new Error('Transaction history endpoint not available in this Canton validator API');
      } else if (response.status === 405) {
        throw new Error('Transaction history retrieval not supported by this endpoint');
      } else if (response.status === 401 || response.status === 403) {
        throw new Error('Authentication required to access transaction history');
      }

      throw new Error(`Transactions API returned ${response.status}: ${errorText}`);
    }

    const data = await response.json();
    console.log('Transactions Data:', JSON.stringify(data, null, 2));

    // Parse the response based on Canton Network API format
    return parseCantonTransactionResponse(data, page, pageSize);
  } catch (err) {
    console.error('Error fetching transaction history:', err);
    throw err;
  }
}

/**
 * Parse Canton Network specific transaction response
 * Canton API returns: { items: [...] }
 */
function parseCantonTransactionResponse(
  data: any,
  page: number,
  pageSize: number
): TransactionHistoryResponse {
  // Canton API returns { items: [...] }
  if (data && data.items && Array.isArray(data.items)) {
    return {
      transactions: data.items.map(parseCantonTransaction),
      total: data.items.length, // Canton uses cursor pagination, so total is items returned
      page,
      pageSize,
    };
  }

  console.warn('Unexpected Canton transaction response format:', data);
  return {
    transactions: [],
    total: 0,
    page,
    pageSize,
  };
}


/**
 * Parse Canton-specific transaction item
 * Canton returns items with transaction_type: "transfer" | "balance_change" | "notification" | "unknown"
 */
function parseCantonTransaction(item: any): Transaction {
  const id = item.event_id || generateTxId();
  const timestamp = item.date || new Date().toISOString();
  const transactionType = item.transaction_type || 'unknown';
  const subtype = item.transaction_subtype || '';

  // Determine our app's transaction type based on Canton's transaction_type
  let type: Transaction['type'] = 'send';
  let amount = '0.00 CC';
  let counterparty: string | undefined;
  let description = item.description || '';

  if (transactionType === 'transfer' && item.sender && item.receivers) {
    // Transfer transaction
    if (item.sender.amount) {
      const amountValue = parseFloat(item.sender.amount);
      amount = `${Math.abs(amountValue).toFixed(2)} CC`;
      type = 'send';
      counterparty = item.receivers[0]?.party;
      if (!description) {
        description = `Sent ${amount} to ${item.receivers.length} receiver(s)`;
      }
    }
  } else if (transactionType === 'balance_change' && item.receivers) {
    // Balance change (typically receive)
    if (item.receivers && item.receivers.length > 0) {
      const amountValue = parseFloat(item.receivers[0].amount || '0');
      amount = `${Math.abs(amountValue).toFixed(2)} CC`;
      type = amountValue > 0 ? 'receive' : 'send';
      counterparty = item.receivers[0]?.party;
      if (!description) {
        description = amountValue > 0 ? `Received ${amount}` : `Balance change: ${amount}`;
      }
    }
  }

  // Check subtype for lock/unlock (ensure subtype is a string first)
  if (subtype && typeof subtype === 'string') {
    const subtypeLower = subtype.toLowerCase();
    if (subtypeLower.includes('lock')) {
      type = 'lock';
      if (!description) description = `Locked ${amount}`;
    } else if (subtypeLower.includes('unlock')) {
      type = 'unlock';
      if (!description) description = `Unlocked ${amount}`;
    }
  }

  return {
    id,
    type,
    amount,
    timestamp,
    status: 'completed', // Canton only returns completed transactions
    counterparty,
    description,
  };
}


/**
 * Generate a unique transaction ID
 */
function generateTxId(): string {
  return `tx_${Date.now()}_${Math.random().toString(36).substring(2, 11)}`;
}

