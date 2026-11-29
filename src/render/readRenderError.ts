import { makeErrorDetailReader } from '../core/makeErrorDetailReader.ts';

export const readRenderError = makeErrorDetailReader('message');
