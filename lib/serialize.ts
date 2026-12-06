import type { Types } from 'mongoose'

/** ObjectId / Date become strings once a Mongo document has been through JSON. */
export type Serialized<T> = T extends Types.ObjectId
  ? string
  : T extends Date
    ? string
    : T extends (infer U)[]
      ? Serialized<U>[]
      : T extends object
        ? { [K in keyof T]: Serialized<T[K]> }
        : T

/** Mongo documents -> plain JSON so they can be passed into client components. */
export function serialize<T>(doc: T): Serialized<T> {
  return JSON.parse(JSON.stringify(doc))
}
