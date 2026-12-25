import { type HostGrantKind, openHostGrant, sealHostGrant } from "./host-grant";
import { isDynamicRecord, isNumber, isString } from "./runtime-values";
import {
  isWatchRelaySealed,
  openWatchReply,
  sealWatchReply,
  verifyWatchProof,
  watchSealedDigest,
} from "./signal-protocol/watch-relay";

export const PHONE_EXCHANGE_PATH = "/phone/v1/exchange";
export const PHONE_FACE_PATH = "/phone/v1/face/";
export const PHONE_EXCHANGE_VERSION = 1;
export const PHONE_EXCHANGE_BODY_LIMIT = 1024 * 1024;
export const PHONE_EXCHANGES_PER_MINUTE = 120;
export const PHONE_CLOCK_SKEW_MS = 5 * 60_000;

const LABEL = "openbot-phone-exchange-v1";
const REQUEST_KIND: HostGrantKind = { version: 1, info: LABEL };
const DEVICE_ID_PATTERN = /^[A-Za-z0-9_-]{8,64}$/u;
const REQUEST_ID_PATTERN = /^[A-Za-z0-9_-]{22}$/u;

export interface PhoneExchangeHead {
  readonly deviceId: string;
  readonly requestId: string;
  readonly sentAt: number;
  readonly counter: number;
}

export interface PhoneExchangeRequest extends PhoneExchangeHead {
  readonly v: typeof PHONE_EXCHANGE_VERSION;
  readonly sealed: string;
  readonly proof: string;
}

export interface PhoneExchangeAnswer {
  readonly v: typeof PHONE_EXCHANGE_VERSION;
  readonly sealed: string;
}

export type PhoneExchangeFailure =
  | { readonly error: "format" | "proof" | "session" | "gone" | "size" | "rate" | "notReady" }
  | { readonly error: "clock"; readonly now: number }
  | { readonly error: "counter"; readonly counter: number };

const isCount = (value: unknown): value is number => isNumber(value) && Number.isSafeInteger(value) && value > 0;

export function decodePhoneExchangeRequest(value: unknown): PhoneExchangeRequest | null {
  if (
    !isDynamicRecord(value) ||
    value.v !== PHONE_EXCHANGE_VERSION ||
    !isString(value.deviceId) ||
    !DEVICE_ID_PATTERN.test(value.deviceId) ||
    !isString(value.requestId) ||
    !REQUEST_ID_PATTERN.test(value.requestId) ||
    !isCount(value.sentAt) ||
    !isCount(value.counter) ||
    !isWatchRelaySealed(value.sealed, PHONE_EXCHANGE_BODY_LIMIT) ||
    !isString(value.proof)
  )
    return null;
  const { deviceId, requestId, sentAt, counter, sealed, proof } = value;
  return { v: PHONE_EXCHANGE_VERSION, deviceId, requestId, sentAt, counter, sealed, proof };
}

export function phoneClockAccepts(sentAt: number, now: number): boolean {
  return Math.abs(now - sentAt) <= PHONE_CLOCK_SKEW_MS;
}

export async function phoneProofMessage(hostId: string, head: PhoneExchangeHead, sealed: string): Promise<string> {
  const { deviceId, requestId, sentAt, counter } = head;
  return JSON.stringify([LABEL, hostId, deviceId, requestId, sentAt, counter, await watchSealedDigest(sealed)]);
}

export async function isPhoneProven(
  hostId: string,
  deviceKey: string,
  request: PhoneExchangeRequest,
): Promise<boolean> {
  return verifyWatchProof(deviceKey, await phoneProofMessage(hostId, request, request.sealed), request.proof);
}

const nonceOf = (hostId: string, { deviceId, requestId }: PhoneExchangeHead) => `${hostId}\n${deviceId}\n${requestId}`;

export function sealPhoneRequest(
  hostId: string,
  hostKey: string,
  head: PhoneExchangeHead,
  request: unknown,
): Promise<string> {
  return sealHostGrant(REQUEST_KIND, hostKey, nonceOf(hostId, head), request);
}

export function openPhoneRequest<T>(
  hostId: string,
  privateKey: CryptoKey,
  head: PhoneExchangeHead,
  sealed: string,
  decode: (value: unknown) => T,
): Promise<T> {
  return openHostGrant(REQUEST_KIND, privateKey, nonceOf(hostId, head), sealed, decode);
}

export async function sealPhoneReply(
  responseKey: string,
  requestId: string,
  reply: unknown,
): Promise<PhoneExchangeAnswer> {
  return {
    v: PHONE_EXCHANGE_VERSION,
    sealed: await sealWatchReply(responseKey, requestId, JSON.stringify(reply)),
  };
}

export async function openPhoneReply<T>(
  responseKey: string,
  requestId: string,
  sealed: string,
  decode: (value: unknown) => T,
): Promise<T> {
  return decode(JSON.parse(await openWatchReply(responseKey, requestId, sealed)));
}
