// Additive catalog. The original v1 objects and IDs are preserved unchanged.
import {expressions as expressionsV1} from './expressions-v1.mjs';
import {expressionsV2} from './expressions-v2.mjs';
export const expressions=Object.freeze([...expressionsV1,...expressionsV2]);
