const encoder = new TextEncoder();
const decoder = new TextDecoder();

/**
 * So sánh constant-time bằng SHA-256 + crypto.subtle.timingSafeEqual
 * (tránh rò rỉ cả độ dài lẫn nội dung mật khẩu).
 */
async function timingSafeStringEqual(a, b) {
  const [hashA, hashB] = await Promise.all([
    crypto.subtle.digest('SHA-256', encoder.encode(a)),
    crypto.subtle.digest('SHA-256', encoder.encode(b)),
  ]);
  return crypto.subtle.timingSafeEqual(hashA, hashB);
}

function unauthorizedResponse() {
  return new Response('Yêu cầu đăng nhập để truy cập DASHBOARD QUẢN TRỊ — KeyVolume Group.', {
    status: 401,
    headers: {
      'WWW-Authenticate': 'Basic realm="KeyVolume Dashboard", charset="UTF-8"',
      'Content-Type': 'text/plain; charset=UTF-8',
      'Cache-Control': 'no-store',
    },
  });
}

function decodeBasicCredentials(headerValue) {
  if (!headerValue || !headerValue.startsWith('Basic ')) return null;
  const encoded = headerValue.slice(6).trim();
  if (!encoded) return null;
  try {
    const binary = atob(encoded);
    const bytes = Uint8Array.from(binary, (c) => c.charCodeAt(0));
    const decoded = decoder.decode(bytes);
    const sepIndex = decoded.indexOf(':');
    if (sepIndex === -1) return null;
    return {
      user: decoded.slice(0, sepIndex),
      pass: decoded.slice(sepIndex + 1),
    };
  } catch {
    return null;
  }
}

export default {
  async fetch(request, env) {
    const expectedUser = typeof env.AUTH_USER === 'string' ? env.AUTH_USER : '';
    const expectedPass = typeof env.AUTH_PASS === 'string' ? env.AUTH_PASS : '';

    // Fail-closed: chưa thiết lập Secret trên Cloudflare thì khóa trang, không mở public
    if (!expectedUser || !expectedPass) {
      return new Response(
        'Chưa thiết lập mật khẩu truy cập. Vui lòng vào Cloudflare → dashboard-quan-tri → Settings → Variables and Secrets và thêm 2 Secret: AUTH_USER và AUTH_PASS.',
        {
          status: 503,
          headers: {
            'Content-Type': 'text/plain; charset=UTF-8',
            'Cache-Control': 'no-store',
          },
        }
      );
    }

    const creds = decodeBasicCredentials(request.headers.get('Authorization'));
    if (!creds) {
      return unauthorizedResponse();
    }

    const [userOk, passOk] = await Promise.all([
      timingSafeStringEqual(creds.user, expectedUser),
      timingSafeStringEqual(creds.pass, expectedPass),
    ]);

    if (!userOk || !passOk) {
      return unauthorizedResponse();
    }

    return env.ASSETS.fetch(request);
  },
};
