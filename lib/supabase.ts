import 'react-native-url-polyfill/auto'
import { createClient, processLock } from '@supabase/supabase-js'
import AsyncStorage from '@react-native-async-storage/async-storage'
import { config } from '@/lib/config'


export const supabase = createClient(
    config.supabase.url,
    config.supabase.anonKey,
    {
        auth: {
            storage: AsyncStorage,
            lock: processLock,
            autoRefreshToken: true,
            persistSession: true,
            detectSessionInUrl: false,
        },
    }
)