# Transaction History Feature

This document describes the transaction history feature added to the Canton Network wallet balance app.

## Overview

The transaction history feature allows users to view their past transactions on the Canton Network, including sends, receives, locks, and unlocks of Canton Coins (CC).

## Architecture

### Backend Service Layer

**File:** `src/services/transactionService.ts`

This module provides the core functionality for fetching and parsing transaction data from the Canton Network validator API.

#### Key Functions:

- `fetchTransactionHistory(token, validatorApiUrl, page, pageSize)` - Fetches transactions from the Canton API
- `parseTransactionResponse(data, page, pageSize)` - Parses various Canton API response formats
- `parseTransaction(txData)` - Converts Canton transaction data to app format

#### Transaction Interface:

```typescript
interface Transaction {
  id: string;
  type: 'send' | 'receive' | 'lock' | 'unlock';
  amount: string;
  timestamp: string;
  status: 'completed' | 'pending' | 'failed';
  counterparty?: string;
  description?: string;
}
```

#### API Endpoint:

The service calls: `${VALIDATOR_API_URL}/wallet/transactions?page=${page}&pageSize=${pageSize}`

### Frontend Component

**File:** `src/components/TransactionHistory.tsx`

React component that displays the transaction history with pagination and refresh functionality.

#### Features:

- Displays transaction list with icons based on transaction type
- Shows transaction details: description, amount, timestamp, counterparty, status
- Pagination support (10 transactions per page)
- Refresh button to reload transactions
- Error handling with fallback to sample data for demonstration
- Responsive design for mobile and desktop

**Styling:** `src/components/TransactionHistory.css`

### Integration

The transaction history component is integrated into the main `App.tsx` and displays automatically when a user is authenticated.

**Location in UI:** Below the user card and balance information

## API Integration

### Expected Canton Network API Format

The service can handle multiple response formats:

1. **Array of transactions:**
   ```json
   [
     {
       "id": "tx_123",
       "type": "send",
       "amount": "25.50",
       "timestamp": "2025-10-24T10:00:00Z",
       "status": "completed"
     }
   ]
   ```

2. **Object with transactions array:**
   ```json
   {
     "transactions": [...],
     "total": 100,
     "page": 1,
     "pageSize": 10
   }
   ```

3. **Object with items array:**
   ```json
   {
     "items": [...],
     "total": 100
   }
   ```

### Transaction Type Detection

The service automatically determines transaction types based on:
- Explicit `type` field in the API response
- Amount sign (negative = send, positive = receive)
- Default fallback to 'send'

### Amount Parsing

Supports various amount field names:
- `amount`
- `value`
- `quantity`
- `effective_unlocked_qty`

All amounts are formatted as "XX.XX CC" (Canton Coins).

### Timestamp Parsing

Supports various timestamp field names:
- `timestamp`
- `created_at`
- `time`
- `date`

## Error Handling

1. **API Endpoint Not Available (404):**
   - Shows sample transaction data for demonstration
   - Displays error message explaining the situation

2. **Authentication Errors:**
   - Uses Auth0 bearer token for all API calls
   - Errors logged to console for debugging

3. **Network Errors:**
   - Displays error message to user
   - Provides refresh button to retry

## Sample Data

When the Canton Network transaction API is not available, the component shows 5 sample transactions demonstrating all transaction types:
- Receive: 100.00 CC (1 day ago)
- Send: 25.50 CC (2 days ago)
- Lock: 50.00 CC (3 days ago)
- Receive: 200.00 CC (4 days ago)
- Unlock: 30.00 CC (5 days ago)

## Testing

### Manual Testing Steps:

1. **Start Development Server:**
   ```bash
   npm run dev
   ```

2. **Login with Auth0:**
   - Click "Login with Auth0" button
   - Complete authentication

3. **View Transaction History:**
   - After login, scroll down to see the Transaction History section
   - Transactions should load automatically

4. **Test Refresh:**
   - Click the "Refresh" button
   - Component should reload transactions

5. **Test Pagination (if applicable):**
   - If more than 10 transactions exist, test Next/Previous buttons

### Build Testing:

```bash
npm run build
```

The build should complete successfully with no TypeScript errors.

## Future Enhancements

Potential improvements for the transaction history feature:

1. **Filtering:**
   - Filter by transaction type (send, receive, lock, unlock)
   - Filter by date range
   - Filter by status

2. **Search:**
   - Search by counterparty
   - Search by transaction ID
   - Search by amount

3. **Export:**
   - Export to CSV
   - Export to PDF
   - Print functionality

4. **Real-time Updates:**
   - WebSocket connection for live transaction updates
   - Auto-refresh on new transactions

5. **Transaction Details Modal:**
   - Click on transaction to see full details
   - View raw Canton Network transaction data
   - Copy transaction ID

6. **Caching:**
   - IndexedDB for offline transaction history
   - Reduce API calls for previously loaded data

7. **Analytics:**
   - Transaction summary (total sent, received)
   - Charts and graphs
   - Monthly/weekly reports

## Dependencies

No new dependencies were added. The feature uses existing packages:
- React 19.1.1
- TypeScript 5.9.3
- Auth0 React SDK 2.6.0

## File Structure

```
src/
├── services/
│   └── transactionService.ts     # Backend service for fetching transactions
├── components/
│   ├── TransactionHistory.tsx    # React component
│   └── TransactionHistory.css    # Component styling
└── App.tsx                        # Updated to include TransactionHistory
```

## Environment Variables

Uses existing environment variables from `.env`:
- `VITE_VALIDATOR_API_URL` - Canton validator API base URL

## Canton Network API Endpoint

The feature assumes the Canton Network validator API provides a transaction history endpoint:

**Endpoint:** `GET /api/validator/v0/wallet/transactions`

**Query Parameters:**
- `page` - Page number (default: 1)
- `pageSize` - Number of transactions per page (default: 10)

**Headers:**
- `Authorization: Bearer {token}` - Auth0 access token
- `Content-Type: application/json`

**Note:** If this endpoint is not yet available in the Canton Network API, the component will gracefully fall back to showing sample data with an explanatory message.
