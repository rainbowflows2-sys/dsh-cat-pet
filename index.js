/**
 * Host half of the green-cat pet bundle.
 *
 * The pet itself lives in the browser; this entry owns the on/off preference so
 * it appears in Settings → General. It starts off: the pet only appears once
 * the switch is turned on.
 *
 * @module @local/suzume-dsh-cat-pet
 */

import Schema from './vendor/schemastery.mjs'

/** Live switch for the floating cat. */
export const Config = Schema.object({
  enabled: Schema.boolean().default(true).volatile(),
})

/** Nothing to wire on the Host side; the Client half reads the same preference. */
export function apply() {}
