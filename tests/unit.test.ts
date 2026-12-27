import assert from 'node:assert/strict';
import { EventEmitter } from 'node:events';
import { describe, it } from 'node:test';
import {
  createRateLimiter,
  parseModelJson,
  parseValidatedImage,
  sanitizeTextField,
  timingSafeMatch,
} from '../server.ts';
import { isAllowedImageType, validateImageFile } from '../src/imageUtils.ts';

describe('stonewall27- Clutterless server guards & validators', () => {
  it('timingSafeMatch validates tokens in constant time', () => {
    assert.equal(timingSafeMatch('clutterless-key', 'clutterless-key'), true);
    assert.equal(timingSafeMatch('clutterless-key', 'clutterless-keX'), false);
    assert.equal(timingSafeMatch('short', 'longer-key'), false);
  });

  it('parseValidatedImage accepts allowed MIME types and rejects unsafe or oversized payloads', () => {
    const validPng = parseValidatedImage('data:image/png;base64,iVBORw0KGgo=');
    assert.ok('mimeType' in validPng);
    assert.equal(validPng.mimeType, 'image/png');
    assert.equal(validPng.base64Data, 'iVBORw0KGgo=');

    const rawJpeg = parseValidatedImage('/9j/4AAQSkZJRg==');
    assert.ok('mimeType' in rawJpeg);
    assert.equal(rawJpeg.mimeType, 'image/jpeg');

    const svgReject = parseValidatedImage('data:image/svg+xml;base64,PHN2Zz48L3N2Zz4=');
    assert.ok('error' in svgReject);
    assert.match(svgReject.error, /Unsupported image format/);

    const badFormat = parseValidatedImage('data:text/plain;base64,SGVsbG8=');
    assert.ok('error' in badFormat);

    const empty = parseValidatedImage('   ');
    assert.ok('error' in empty);

    const tooLarge = parseValidatedImage('a'.repeat(10 * 1024 * 1024 + 10));
    assert.ok('error' in tooLarge);
    assert.match(tooLarge.error, /maximum allowed size/);

    const remoteUrl = parseValidatedImage('https://images.unsplash.com/photo-1507089947368-19c1da9775ae');
    assert.ok('error' in remoteUrl);
    assert.match(remoteUrl.error, /base64 data URL/);

    const localPath = parseValidatedImage('/samples/library-suite.jpg');
    assert.ok('error' in localPath);

    const notBase64 = parseValidatedImage('this is not base64!!!');
    assert.ok('error' in notBase64);
    assert.match(notBase64.error, /base64|JPEG, PNG, or WebP/);

    const mimeMismatch = parseValidatedImage('data:image/png;base64,/9j/4AAQSkZJRg==');
    assert.ok('error' in mimeMismatch);
    assert.match(mimeMismatch.error, /does not match/);
  });

  it('sanitizeTextField normalizes newlines, applies fallbacks, and enforces length caps', () => {
    assert.equal(sanitizeTextField(undefined, 'Living Room'), 'Living Room');
    assert.equal(sanitizeTextField('   ', 'Fallback'), 'Fallback');
    assert.equal(sanitizeTextField('Minimalist\nWarm\r\nOak', 'Default'), 'Minimalist Warm Oak');
    assert.equal(sanitizeTextField('x'.repeat(200), 'Default', 50).length, 50);
  });

  it('createRateLimiter enforces per-IP limits and returns 429 with Retry-After', () => {
    const limiter = createRateLimiter(2);
    const makeRes = () => {
      const ee = new EventEmitter() as any;
      ee.headers = {} as Record<string, unknown>;
      ee.statusCode = 200;
      ee.body = null;
      ee.setHeader = (k: string, v: unknown) => {
        ee.headers[k] = v;
      };
      ee.status = (code: number) => {
        ee.statusCode = code;
        return ee;
      };
      ee.json = (payload: unknown) => {
        ee.body = payload;
        return ee;
      };
      return ee;
    };

    const req = { ip: '198.51.100.42', socket: { remoteAddress: '198.51.100.42' } } as any;

    for (let i = 0; i < 2; i++) {
      let called = false;
      const res = makeRes();
      limiter(req, res, () => {
        called = true;
      });
      assert.equal(called, true);
      res.emit('finish');
    }

    let thirdCalled = false;
    const thirdRes = makeRes();
    limiter(req, thirdRes, () => {
      thirdCalled = true;
    });
    assert.equal(thirdCalled, false);
    assert.equal(thirdRes.statusCode, 429);
    assert.ok(Number(thirdRes.headers['Retry-After']) > 0);
  });

  it('parseModelJson accepts fenced model output and client helpers reject unsafe uploads', () => {
    assert.deepEqual(parseModelJson('```json\n{"roomName":"Loft"}\n```'), { roomName: 'Loft' });
    assert.equal(isAllowedImageType('image/gif'), false);
    assert.equal(isAllowedImageType('image/webp'), true);

    const gif = { type: 'image/gif', size: 1200 } as File;
    assert.match(validateImageFile(gif) || '', /JPEG, PNG, or WebP/);

    const huge = { type: 'image/jpeg', size: 8 * 1024 * 1024 } as File;
    assert.match(validateImageFile(huge) || '', /7.5MB/);
  });
});
