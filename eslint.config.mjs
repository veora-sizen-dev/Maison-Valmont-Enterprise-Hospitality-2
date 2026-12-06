/*
 * Copyright (c) [YEAR] [OWNER_LEGAL_NAME]. All rights reserved.
 * Licensed under the Proprietary Commercial License (SEE LICENSE IN LICENSE).
 */
import { defineConfig } from "eslint/config";
import next from "eslint-config-next";
import firebaseRulesPlugin from "@firebase/eslint-plugin-security-rules";

export default defineConfig([
  {
    ignores: ["dist/**/*", ".next/**/*", "node_modules/**/*", ".ip-backup/**/*", ".playwright-cli/**/*", "WEBSITE-SALE-PACKAGE/**/*"],
  },
  ...next,
  firebaseRulesPlugin.configs["flat/recommended"],
]);
