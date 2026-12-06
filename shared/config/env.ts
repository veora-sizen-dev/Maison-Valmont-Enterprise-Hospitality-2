/*
 * Copyright (c) [YEAR] [OWNER_LEGAL_NAME]. All rights reserved.
 * Licensed under the Proprietary Commercial License (SEE LICENSE IN LICENSE).
 */
import { z } from 'zod';

export const EnvSchema = z.object({
  APP_ENV: z.enum(['development', 'staging', 'production']).default('development'),
  PLATFORM_MODE: z.enum(['combined', 'restaurant', 'hotel']).default('combined'),
  DATA_ADAPTER: z
    .enum([
      'mock',
      'rest',
      'graphql',
      'trpc',
      'supabase',
      'firebase',
      'appwrite',
      'pocketbase',
      'hasura',
      'postgrest',
      'mongodb',
      'strapi',
      'directus',
      'sanity',
    ])
    .default('firebase'),
  API_BASE_URL: z.string().default('https://api.maisonvalmont.example/v2'),
  GRAPHQL_ENDPOINT: z.string().default('https://api.maisonvalmont.example/graphql'),
  TRPC_ENDPOINT: z.string().default('https://api.maisonvalmont.example/trpc'),
  WS_ENDPOINT: z.string().default('wss://realtime.maisonvalmont.example/ws'),
  SSE_ENDPOINT: z.string().default('https://realtime.maisonvalmont.example/events'),
  SUPABASE_URL: z.string().default(''),
  SUPABASE_ANON_KEY: z.string().default(''),
  FIREBASE_PROJECT_ID: z.string().default(''),
  APPWRITE_ENDPOINT: z.string().default(''),
  APPWRITE_PROJECT_ID: z.string().default(''),
  POCKETBASE_URL: z.string().default(''),
  HASURA_ENDPOINT: z.string().default(''),
  POSTGREST_URL: z.string().default(''),
  MONGODB_DATA_API_URL: z.string().default(''),
  CMS_ENDPOINT: z.string().default(''),
  PAYMENT_PROVIDER: z
    .enum(['stripe', 'paypal', 'apple_pay', 'google_pay', 'adyen_regional'])
    .default('stripe'),
  DEFAULT_TENANT: z.string().default('valmont-group'),
  DEFAULT_BRANCH: z.string().default('paris-flagship'),
});

export type AppEnvConfig = z.infer<typeof EnvSchema>;

export function getValidatedEnv(): AppEnvConfig {
  return EnvSchema.parse({
    APP_ENV: process.env.NEXT_PUBLIC_APP_ENV || 'development',
    PLATFORM_MODE: process.env.NEXT_PUBLIC_PLATFORM_MODE || 'combined',
    DATA_ADAPTER: process.env.NEXT_PUBLIC_DATA_ADAPTER || 'firebase',
    API_BASE_URL: process.env.NEXT_PUBLIC_API_BASE_URL || 'https://api.maisonvalmont.example/v2',
    GRAPHQL_ENDPOINT: process.env.NEXT_PUBLIC_GRAPHQL_ENDPOINT || 'https://api.maisonvalmont.example/graphql',
    TRPC_ENDPOINT: process.env.NEXT_PUBLIC_TRPC_ENDPOINT || 'https://api.maisonvalmont.example/trpc',
    WS_ENDPOINT: process.env.NEXT_PUBLIC_WS_ENDPOINT || 'wss://realtime.maisonvalmont.example/ws',
    SSE_ENDPOINT: process.env.NEXT_PUBLIC_SSE_ENDPOINT || 'https://realtime.maisonvalmont.example/events',
    SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL || '',
    SUPABASE_ANON_KEY: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '',
    FIREBASE_PROJECT_ID:
      process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID &&
      process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID !== 'your-firebase-project-id' &&
      process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID !== 'remixed-project-id'
        ? process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID
        : '',
    APPWRITE_ENDPOINT: process.env.NEXT_PUBLIC_APPWRITE_ENDPOINT || '',
    APPWRITE_PROJECT_ID: process.env.NEXT_PUBLIC_APPWRITE_PROJECT_ID || '',
    POCKETBASE_URL: process.env.NEXT_PUBLIC_POCKETBASE_URL || '',
    HASURA_ENDPOINT: process.env.NEXT_PUBLIC_HASURA_ENDPOINT || '',
    POSTGREST_URL: process.env.NEXT_PUBLIC_POSTGREST_URL || '',
    MONGODB_DATA_API_URL: process.env.NEXT_PUBLIC_MONGODB_DATA_API_URL || '',
    CMS_ENDPOINT: process.env.NEXT_PUBLIC_CMS_ENDPOINT || '',
    PAYMENT_PROVIDER: process.env.NEXT_PUBLIC_PAYMENT_PROVIDER || 'stripe',
    DEFAULT_TENANT: process.env.NEXT_PUBLIC_DEFAULT_TENANT || 'valmont-group',
    DEFAULT_BRANCH: process.env.NEXT_PUBLIC_DEFAULT_BRANCH || 'paris-flagship',
  });
}

export interface FeatureFlags {
  enableQrMenu: boolean;
  enable360Tour: boolean;
  enableLoyaltyProgram: boolean;
  enableSplitBill: boolean;
  enableOfflineQueue: boolean;
  enableRealtimeStream: boolean;
  enablePwaInstall: boolean;
  enableBotProtection: boolean;
  enablePermissibleUseGate: boolean;
  enableUgcCategoryFilter: boolean;
}

export const DEFAULT_FEATURE_FLAGS: FeatureFlags = {
  enableQrMenu: true,
  enable360Tour: true,
  enableLoyaltyProgram: true,
  enableSplitBill: true,
  enableOfflineQueue: true,
  enableRealtimeStream: true,
  enablePwaInstall: true,
  enableBotProtection: true,
  enablePermissibleUseGate: false,
  enableUgcCategoryFilter: false,
};
