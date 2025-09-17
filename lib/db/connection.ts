import { drizzle } from 'drizzle-orm/postgres-js'
import postgres from 'postgres'
import * as schema from './schema/notes'

// Database connection
const connectionString = process.env.DATABASE_URL!

// Disable prefetch as it is not supported for "Transaction" pool mode
const client = postgres(connectionString, { 
    prepare: false,
    connect_timeout: 30,
    idle_timeout: 20,
    max_lifetime: 60 * 30,
    max: 10
})
export const db = drizzle(client, { schema })

export type Database = typeof db
