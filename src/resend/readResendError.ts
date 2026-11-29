import { makeErrorDetailReader } from '../core/makeErrorDetailReader.ts';

export const readResendError = makeErrorDetailReader('message');
