// Loaded with `--import` before the UI unit tests (see package.json "test").
import { register } from 'node:module';
register('./assets-hooks.mjs', import.meta.url);
