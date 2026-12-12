// The factory's untrusted-input sanitizer (anlinguist/globalhost, packages/sanitize), copied here so this repo builds on
// its own. The prompt formatters are left out: this Worker only cleans text. NOTICE carries the upstream license.
export {
  DEFAULT_MAX_LENGTH,
  UNTRUSTED_PREAMBLE,
  fenceUntrusted,
  fenceUntrustedReport,
  neutralizeFenceTags,
  sanitizeUntrusted,
  sanitizeUntrustedReport,
  type FenceInput,
  type SanitizeOptions,
  type SanitizeReport,
} from "./untrusted.js";
export { maskSecrets, stripControlChars, type Normalization, type SecretKind } from "./vendor/sanitize.js";
