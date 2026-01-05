-- =====================================================
-- TRADING JOURNAL - SUPABASE DATABASE SETUP
-- Run this SQL in your Supabase SQL Editor
-- =====================================================

-- 1. Create trades table
CREATE TABLE IF NOT EXISTS trades (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    date DATE NOT NULL DEFAULT CURRENT_DATE,
    instrument TEXT NOT NULL DEFAULT 'MNQ',
    direction TEXT NOT NULL CHECK (direction IN ('Long', 'Short')),
    pnl DECIMAL(10,2) NOT NULL DEFAULT 0,
    contracts INTEGER NOT NULL DEFAULT 1,
    reason TEXT,
    corrections TEXT,
    confluences TEXT[] DEFAULT '{}',
    emotions TEXT[] DEFAULT '{}',
    notes TEXT,
    images TEXT[] DEFAULT '{}',
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 2. Create rules table
CREATE TABLE IF NOT EXISTS rules (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    content TEXT NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 3. Insert default rules
INSERT INTO rules (content) VALUES 
    ('Máximo 3 trades por día'),
    ('Solo trades A+'),
    ('Stop loss obligatorio')
ON CONFLICT DO NOTHING;

-- 4. Enable Row Level Security (RLS)
ALTER TABLE trades ENABLE ROW LEVEL SECURITY;
ALTER TABLE rules ENABLE ROW LEVEL SECURITY;

-- 5. Create policies for public access (for now, without auth)
-- WARNING: This allows anyone to read/write. Add authentication later!
CREATE POLICY "Allow all operations on trades" ON trades
    FOR ALL USING (true) WITH CHECK (true);

CREATE POLICY "Allow all operations on rules" ON rules
    FOR ALL USING (true) WITH CHECK (true);

-- 6. Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_trades_date ON trades(date);
CREATE INDEX IF NOT EXISTS idx_trades_created_at ON trades(created_at);

-- =====================================================
-- OPTIONAL: Create storage bucket for images
-- =====================================================
-- Go to Storage in Supabase Dashboard and create a bucket called "trade-images"
-- Make it PUBLIC for easy image access

-- =====================================================
-- ACCOUNT TRANSACTIONS TABLE (for tracking balance)
-- =====================================================

-- 7. Create account_transactions table
CREATE TABLE IF NOT EXISTS account_transactions (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    type TEXT NOT NULL CHECK (type IN ('deposit', 'withdrawal', 'initial')),
    amount DECIMAL(12,2) NOT NULL,
    description TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 8. Enable RLS for transactions
ALTER TABLE account_transactions ENABLE ROW LEVEL SECURITY;

-- 9. Create policy for transactions
CREATE POLICY "Allow all operations on account_transactions" ON account_transactions
    FOR ALL USING (true) WITH CHECK (true);

-- 10. Create index for faster queries
CREATE INDEX IF NOT EXISTS idx_transactions_created_at ON account_transactions(created_at);

-- =====================================================
-- PLAYBOOKS - STRATEGIES TABLE
-- =====================================================

-- 11. Create strategies table
CREATE TABLE IF NOT EXISTS strategies (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    name TEXT NOT NULL,
    description TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 12. Enable RLS for strategies
ALTER TABLE strategies ENABLE ROW LEVEL SECURITY;

-- 13. Create policy for strategies
CREATE POLICY "Allow all operations on strategies" ON strategies
    FOR ALL USING (true) WITH CHECK (true);

-- 14. Add strategy_id to trades table (Foreign Key)
ALTER TABLE trades 
ADD COLUMN IF NOT EXISTS strategy_id UUID REFERENCES strategies(id) ON DELETE SET NULL;

-- 15. Create index for strategy_id
CREATE INDEX IF NOT EXISTS idx_trades_strategy_id ON trades(strategy_id);
