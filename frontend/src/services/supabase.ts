import { createClient } from '@supabase/supabase-js'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || 'https://ztgnajfivrkvlbqejarx.supabase.co'
const supabaseKey = import.meta.env.VITE_SUPABASE_ANON_KEY || 'sb_publishable_Vn8H155Y7A6GDVUlGYC0Lg_aJt31o_X'

export const supabase = createClient(supabaseUrl, supabaseKey)
