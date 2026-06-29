/**
 * PostgreSQL Database Client
 * Connection pool for pipeline metadata storage
 */

import { Pool, PoolClient, QueryResult } from 'pg'

// Global connection pool (singleton pattern)
let pool: Pool | null = null

/**
 * Get or create PostgreSQL connection pool
 */
export function getPool(): Pool {
  if (!pool) {
    pool = new Pool({
      connectionString: process.env.DATABASE_URL,
      max: 20, // Maximum number of clients in the pool
      idleTimeoutMillis: 30000, // Close idle clients after 30s
      connectionTimeoutMillis: 2000, // Timeout if can't connect in 2s
    })

    pool.on('error', (err) => {
      console.error('Unexpected database pool error:', err)
    })

    pool.on('connect', () => {
      console.log('New database client connected')
    })
  }

  return pool
}

/**
 * Execute a query against the database
 */
export async function query(
  text: string,
  params?: any[]
): Promise<QueryResult> {
  const pool = getPool()
  const start = Date.now()

  try {
    const result = await pool.query(text, params)
    const duration = Date.now() - start

    // Log slow queries (> 1s)
    if (duration > 1000) {
      console.warn(`Slow query (${duration}ms):`, text.substring(0, 100))
    }

    return result
  } catch (error) {
    console.error('Database query error:', error)
    console.error('Query:', text)
    console.error('Params:', params)
    throw error
  }
}

/**
 * Get a client from the pool for transactions
 */
export async function getClient(): Promise<PoolClient> {
  const pool = getPool()
  return pool.connect()
}

/**
 * Close the connection pool (for cleanup)
 */
export async function closePool(): Promise<void> {
  if (pool) {
    await pool.end()
    pool = null
    console.log('Database pool closed')
  }
}

/**
 * Database client instance (re-export for convenience)
 */
export const db = {
  query,
  getClient,
  getPool,
  close: closePool,
}

export default db
