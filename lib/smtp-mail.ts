import nodemailer from 'nodemailer'
import { getSmtpConfig, smtpTransportOptions } from './smtp-config'

type SmtpConfig = Extract<ReturnType<typeof getSmtpConfig>, { ok: true }>
type Message = { to: string; replyTo: string; subject: string; text: string; html: string }

export function createInquiryMailer(config: SmtpConfig) {
  const transport = nodemailer.createTransport(smtpTransportOptions(config))
  return {
    async verify() { await transport.verify() },
    async send(message: Message) {
      const result = await transport.sendMail({ ...message, from: config.from,
        envelope: { from: config.from, to: [message.to] } })
      // SMTP acceptance is not proof of inbox delivery. Never return success
      // when the intended single recipient was rejected or left unaccepted.
      if (result.rejected.length || !result.accepted.some(recipient =>
        typeof recipient === 'string' && recipient.toLowerCase() === message.to.toLowerCase())) {
        throw Object.assign(new Error('Recipient was not accepted'), { code: 'ERECIPIENT' })
      }
    },
    close() { transport.close() },
  }
}

// Log bounded categories only, never provider strings, auth commands, addresses,
// credentials, message content, SMTP responses, or exception stacks.
export function safeSmtpError(error: unknown) {
  const details = error && typeof error === 'object' ? error as { code?: unknown; responseCode?: unknown; command?: unknown; response?: unknown } : {}
  const allowed = ['EAUTH', 'ECONNECTION', 'ESOCKET', 'ETIMEDOUT', 'EDNS', 'ETLS', 'EENVELOPE', 'EMESSAGE', 'ERECIPIENT', 'ECONNREFUSED', 'ECONNRESET', 'ENOTFOUND']
  const code = typeof details.code === 'string' && allowed.includes(details.code) ? details.code : 'SMTP_ERROR'
  const responseCode = typeof details.responseCode === 'number' && Number.isInteger(details.responseCode) &&
    details.responseCode >= 400 && details.responseCode <= 599 ? details.responseCode : undefined
  // Keep diagnostics useful without logging provider text, addresses or AUTH data.
  const stage = details.command === 'MAIL FROM' ? 'sender' :
    details.command === 'RCPT TO' ? 'recipient' : details.command === 'DATA' ? 'message' : undefined
  const response = typeof details.response === 'string' ? details.response.slice(0, 1000) : ''
  const enhancedStatus = response.match(/\b([45]\.\d{1,3}\.\d{1,3})\b/)?.[1]
  const policy = /\bcommand rejected\b/i.test(response) ? 'command_rejected' :
    /relay(?:ing)?(?: access)? (?:denied|not permitted)|relay.*not allowed/i.test(response) ? 'relay_denied' :
    /sender address rejected|sender.*not owned|domain of sender address/i.test(response) ? 'sender_rejected' :
    /user unknown|unknown user|no such user|recipient address rejected|mailbox unavailable/i.test(response) ? 'recipient_rejected' : undefined
  return { code, responseCode,
    ...(stage ? { stage } : {}),
    ...(enhancedStatus ? { enhancedStatus } : {}),
    ...(policy ? { policy } : {}),
  }
}
