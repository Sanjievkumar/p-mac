const RECIPIENT_EMAIL = 'senthil@promactech.com';
const FORMSUBMIT_ENDPOINT = `https://formsubmit.co/ajax/${RECIPIENT_EMAIL}`;

/**
 * Send form submission data to senthil@promactech.com via FormSubmit AJAX API.
 * On the very first live submission from the deployed site, FormSubmit sends a
 * one-time activation confirmation email to senthil@promactech.com.
 */
export async function sendEnquiryEmail({
  subject,
  replyTo,
  payload,
  honeypot = '',
}) {
  if (honeypot) {
    return { ok: true };
  }

  const body = {
    ...payload,
    _subject: subject,
    _template: 'table',
    _captcha: 'false',
    ...(replyTo ? { _replyto: replyTo } : {}),
  };

  const response = await fetch(FORMSUBMIT_ENDPOINT, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
    },
    body: JSON.stringify(body),
  });

  let data;
  try {
    data = await response.json();
  } catch {
    data = null;
  }

  const isSuccess =
    response.ok &&
    (data?.success === true || data?.success === 'true');

  if (!isSuccess) {
    const errorMessage =
      data?.message ||
      'Unable to send enquiry right now. Please try emailing senthil@promactech.com directly.';
    throw new Error(errorMessage);
  }

  return { ok: true, message: data?.message || 'Sent' };
}
