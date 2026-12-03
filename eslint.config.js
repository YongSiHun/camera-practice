import parser from '@typescript-eslint/parser';
export default [{files:['**/*.{js,mjs,ts,tsx}'],languageOptions:{parser,parserOptions:{ecmaVersion:'latest',sourceType:'module',ecmaFeatures:{jsx:true}}},rules:{'no-debugger':'error','no-duplicate-case':'error','no-dupe-keys':'error','no-unreachable':'error','valid-typeof':'error'}}];
