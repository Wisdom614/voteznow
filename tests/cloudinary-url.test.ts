import { describe, expect, it } from 'vitest';
import {
  isAllowedCloudinaryImageUrl,
  optimizeCloudinaryUrl,
} from '../src/lib/cloudinary/url';

describe('optimizeCloudinaryUrl', () => {
  it('injects transforms into standard versioned Cloudinary URLs', () => {
    const input =
      'https://res.cloudinary.com/du59slykl/image/upload/v1798224000/voteznow/events/wjzekpjnkq3errrqlzmu.png';
    expect(optimizeCloudinaryUrl(input, 'logo')).toBe(
      'https://res.cloudinary.com/du59slykl/image/upload/f_auto,q_auto,w_128,h_128,c_limit/v1798224000/voteznow/events/wjzekpjnkq3errrqlzmu.png',
    );
    expect(optimizeCloudinaryUrl(input, 'card')).toBe(
      'https://res.cloudinary.com/du59slykl/image/upload/f_auto,q_auto,w_640,h_800,c_fill,g_face/v1798224000/voteznow/events/wjzekpjnkq3errrqlzmu.png',
    );
  });

  it('injects transforms into unversioned Cloudinary URLs', () => {
    const input =
      'https://res.cloudinary.com/du59slykl/image/upload/voteznow/contestants/sample.jpg';
    expect(optimizeCloudinaryUrl(input, 'avatar')).toBe(
      'https://res.cloudinary.com/du59slykl/image/upload/f_auto,q_auto,w_144,h_144,c_fill,g_face/voteznow/contestants/sample.jpg',
    );
  });

  it('leaves already-transformed Cloudinary URLs untouched', () => {
    const input =
      'https://res.cloudinary.com/du59slykl/image/upload/f_auto,q_auto,w_400/v1798224000/voteznow/sample.jpg';
    expect(optimizeCloudinaryUrl(input, 'card')).toBe(input);

    const singleTransform =
      'https://res.cloudinary.com/du59slykl/image/upload/w_500/v1798224000/voteznow/sample.jpg';
    expect(optimizeCloudinaryUrl(singleTransform, 'profile')).toBe(singleTransform);
  });

  it('skips SVG assets on Cloudinary', () => {
    const svg =
      'https://res.cloudinary.com/du59slykl/image/upload/v1798224000/voteznow/logo.svg';
    expect(optimizeCloudinaryUrl(svg, 'logo')).toBe(svg);
  });

  it('leaves non-Cloudinary URLs untouched', () => {
    const other = 'https://example.com/images/photo.jpg';
    expect(optimizeCloudinaryUrl(other, 'hero')).toBe(other);
  });

  it('returns empty string for null, undefined, empty, or unsafe non-HTTPS inputs', () => {
    expect(optimizeCloudinaryUrl(null, 'logo')).toBe('');
    expect(optimizeCloudinaryUrl(undefined, 'logo')).toBe('');
    expect(optimizeCloudinaryUrl('', 'logo')).toBe('');
    expect(optimizeCloudinaryUrl('javascript:alert(1)', 'logo')).toBe('');
    expect(optimizeCloudinaryUrl('http://127.0.0.1/internal.png', 'hero')).toBe('');
  });
});

describe('isAllowedCloudinaryImageUrl', () => {
  it('allows valid HTTPS Cloudinary raster image uploads matching the cloud name', () => {
    expect(
      isAllowedCloudinaryImageUrl(
        'https://res.cloudinary.com/du59slykl/image/upload/v1798224000/voteznow/events/sample.jpg',
        'du59slykl',
      ),
    ).toBe(true);
  });

  it('rejects wrong cloud names, non-HTTPS, SSRF targets, userinfo tricks, and SVGs', () => {
    expect(
      isAllowedCloudinaryImageUrl(
        'https://res.cloudinary.com/other-cloud/image/upload/v1/sample.jpg',
        'du59slykl',
      ),
    ).toBe(false);
    expect(
      isAllowedCloudinaryImageUrl(
        'http://res.cloudinary.com/du59slykl/image/upload/v1/sample.jpg',
        'du59slykl',
      ),
    ).toBe(false);
    expect(
      isAllowedCloudinaryImageUrl('http://169.254.169.254/latest/meta-data/', 'du59slykl'),
    ).toBe(false);
    expect(
      isAllowedCloudinaryImageUrl('https://127.0.0.1/secret.png', 'du59slykl'),
    ).toBe(false);
    expect(
      isAllowedCloudinaryImageUrl(
        'https://res.cloudinary.com/du59slykl/image/upload/v1/logo.svg',
        'du59slykl',
      ),
    ).toBe(false);
    expect(
      isAllowedCloudinaryImageUrl(
        'https://user@res.cloudinary.com/du59slykl/image/upload/v1/sample.jpg',
        'du59slykl',
      ),
    ).toBe(false);
  });
});
