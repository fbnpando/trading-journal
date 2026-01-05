import { createClient } from '@supabase/supabase-js'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY

export const supabase = createClient(supabaseUrl, supabaseAnonKey)

// Helper functions for trades
export const tradesService = {
    async getAll() {
        const { data, error } = await supabase
            .from('trades')
            .select('*')
            .order('created_at', { ascending: false })

        if (error) throw error
        return data || []
    },

    async create(trade) {
        const { data, error } = await supabase
            .from('trades')
            .insert([trade])
            .select()
            .single()

        if (error) throw error
        return data
    },

    async delete(id) {
        const { error } = await supabase
            .from('trades')
            .delete()
            .eq('id', id)

        if (error) throw error
    }
}

// Helper functions for rules
export const rulesService = {
    async getAll() {
        const { data, error } = await supabase
            .from('rules')
            .select('*')
            .order('created_at', { ascending: true })

        if (error) throw error
        return data || []
    },

    async create(rule) {
        const { data, error } = await supabase
            .from('rules')
            .insert([rule])
            .select()
            .single()

        if (error) throw error
        return data
    },

    async delete(id) {
        const { error } = await supabase
            .from('rules')
            .delete()
            .eq('id', id)

        if (error) throw error
    }
}

// Helper functions for storage (images)
export const storageService = {
    async uploadImage(file) {
        const fileExt = file.name.split('.').pop()
        const fileName = `${Date.now()}-${Math.random().toString(36).substr(2)}.${fileExt}`

        const { data, error } = await supabase.storage
            .from('trade-images')
            .upload(fileName, file, {
                cacheControl: '3600',
                upsert: false
            })

        if (error) throw error

        // Get public URL
        const { data: urlData } = supabase.storage
            .from('trade-images')
            .getPublicUrl(fileName)

        return urlData.publicUrl
    },

    async deleteImage(url) {
        // Extract filename from URL
        const fileName = url.split('/').pop()
        const { error } = await supabase.storage
            .from('trade-images')
            .remove([fileName])

        if (error) throw error
    }
}

// Helper functions for account transactions
export const transactionsService = {
    async getAll() {
        const { data, error } = await supabase
            .from('account_transactions')
            .select('*')
            .order('created_at', { ascending: false })

        if (error) throw error
        return data || []
    },

    async create(transaction) {
        const { data, error } = await supabase
            .from('account_transactions')
            .insert([transaction])
            .select()
            .single()

        if (error) throw error
        return data
    },

    async delete(id) {
        const { error } = await supabase
            .from('account_transactions')
            .delete()
            .eq('id', id)

        if (error) throw error
    }
}

// Helper functions for strategies (playbooks)
export const strategiesService = {
    async getAll(userId) {
        // If no userId provided, return empty or handle based on RLS (usually returns empty if RLS is on and we don't filter, but explicit filter is safer)
        // Actually RLS handles it, but filtering avoids ambiguity.
        // Let's rely on the caller passing userId to be explicit.
        if (!userId) return []

        const { data, error } = await supabase
            .from('strategies')
            .select('*')
            .eq('user_id', userId)
            .order('created_at', { ascending: true })

        if (error) throw error
        return data || []
    },

    async create(strategy) {
        const { data, error } = await supabase
            .from('strategies')
            .insert([strategy])
            .select()
            .single()

        if (error) throw error
        return data
    },

    async delete(id) {
        const { error } = await supabase
            .from('strategies')
            .delete()
            .eq('id', id)

        if (error) throw error
    }
}
