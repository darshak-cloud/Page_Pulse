const { performance } = require('node:perf_hooks');

function normalizeTargetUrl(input) {
  if (typeof input !== 'string' || !input.trim()) {
    throw new Error('URL is required');
  }

  const trimmed = input.trim();
  const hasScheme = /^[a-zA-Z][a-zA-Z\d+\-.]*:/.test(trimmed);
  const prefixed = hasScheme ? trimmed : `https://${trimmed}`;

  let parsed;
  try {
    parsed = new URL(prefixed);
  } catch {
    throw new Error('Invalid URL');
  }

  if (!['http:', 'https:'].includes(parsed.protocol)) {
    throw new Error('Unsupported protocol');
  }

  if (!hasScheme) {
    const hostname = parsed.hostname.toLowerCase();
    const looksLikeHost =
      hostname === 'localhost' ||
      /^\d{1,3}(\.\d{1,3}){3}$/.test(hostname) ||
      hostname.includes('.');

    if (!looksLikeHost) {
      throw new Error('Invalid URL');
    }
  }

  return parsed.toString();
}

function stripTags(html) {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<noscript[\s\S]*?<\/noscript>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/\s+/g, ' ')
    .trim();
}

function countMissingAltImages(html) {
  const matches = html.match(/<img\b[^>]*>/gi) || [];
  return matches.filter((tag) => {
    const altMatch = tag.match(/\balt\s*=\s*(["'])(.*?)\1/i);
    if (!altMatch) {
      return true;
    }
    return altMatch[2].trim().length === 0;
  }).length;
}

function analyzeHtml(html, contentType = '') {
  if (typeof html !== 'string' || !html.trim()) {
    throw new Error('Empty HTML response');
  }

  if (contentType && !/html/i.test(contentType)) {
    throw new Error('Non-HTML response');
  }

  const titleMatch = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
  const descriptionMatch = html.match(/<meta[^>]*name\s*=\s*["']description["'][^>]*content\s*=\s*["']([^"']*)["'][^>]*>/i)
    || html.match(/<meta[^>]*content\s*=\s*["']([^"']*)["'][^>]*name\s*=\s*["']description["'][^>]*>/i);
  const h1Matches = html.match(/<h1\b[^>]*>/gi) || [];
  const text = stripTags(html);
  const wordCount = text ? text.split(/\s+/).filter(Boolean).length : 0;

  return {
    title: titleMatch ? titleMatch[1].replace(/\s+/g, ' ').trim() : '',
    metaDescription: descriptionMatch ? descriptionMatch[1].replace(/\s+/g, ' ').trim() : '',
    h1Count: h1Matches.length,
    missingAltImages: countMissingAltImages(html),
    approximateWordCount: wordCount
  };
}

async function fetchPageReport(targetUrl) {
  const startedAt = performance.now();
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(new Error('Timeout')), 10000);

  try {
    const response = await fetch(targetUrl, {
      signal: controller.signal,
      headers: {
        'User-Agent': 'PagePulse/1.0 (+Digital Heroes internship task)'
      }
    });

    const contentType = response.headers.get('content-type') || '';
    if (!/html/i.test(contentType)) {
      throw new Error('Non-HTML response');
    }

    const html = await response.text();
    const parsed = analyzeHtml(html, contentType);
    const responseTimeMs = Math.round(performance.now() - startedAt);

    return {
      url: targetUrl,
      httpStatus: response.status,
      responseTimeMs,
      ...parsed
    };
  } catch (error) {
    if (error && error.name === 'AbortError') {
      throw new Error('Request timeout');
    }
    throw error;
  } finally {
    clearTimeout(timeout);
  }
}

module.exports = {
  normalizeTargetUrl,
  analyzeHtml,
  fetchPageReport
};
