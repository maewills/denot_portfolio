import { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Privacy Policy - Denot",
  description: "Privacy policy for Denot website and services.",
};

export default function PrivacyPolicy() {
  return (
    <div style={{
      minHeight: '100vh',
      backgroundColor: 'var(--color-paper)',
      padding: 'clamp(40px, 8vw, 80px)',
      fontFamily: 'var(--font-serif)',
    }}>
      <div style={{
        maxWidth: '800px',
        margin: '0 auto',
      }}>
        {/* Header */}
        <Link 
          href="/"
          style={{
            color: 'var(--color-ink)',
            textDecoration: 'none',
            fontSize: '1rem',
            marginBottom: '2rem',
            display: 'inline-block',
            fontFamily: 'var(--font-sans)',
          }}
        >
          ← Back to Home
        </Link>

        <h1 style={{
          fontSize: 'clamp(2.5rem, 6vw, 4rem)',
          color: 'var(--color-ink)',
          fontFamily: 'var(--font-display)',
          letterSpacing: '-0.02em',
          marginBottom: '2rem',
          lineHeight: 1.1,
        }}>
          Privacy Policy
        </h1>

        <div style={{
          fontSize: '1.1rem',
          lineHeight: 1.7,
          color: 'var(--color-charcoal)',
          fontFamily: 'var(--font-sans)',
        }}>
          <p style={{ marginBottom: '1.5rem' }}>
            <strong>Last updated:</strong> {new Date().toLocaleDateString()}
          </p>

          <h2 style={{
            fontSize: '1.8rem',
            fontFamily: 'var(--font-display)',
            color: 'var(--color-ink)',
            marginTop: '2.5rem',
            marginBottom: '1rem',
          }}>
            Information We Collect
          </h2>
          
          <p style={{ marginBottom: '1.5rem' }}>
            We collect information to provide better services to all our users. The types of information we collect include:
          </p>

          <ul style={{ marginBottom: '1.5rem', paddingLeft: '1.5rem' }}>
            <li style={{ marginBottom: '0.5rem' }}>
              <strong>Log Data:</strong> When you visit our website, our servers may record information that your browser sends, such as your IP address, browser type, and language preferences.
            </li>
            <li style={{ marginBottom: '0.5rem' }}>
              <strong>Cookies:</strong> We use cookies and similar technologies to enhance your experience, analyze site traffic, and personalize content.
            </li>
            <li style={{ marginBottom: '0.5rem' }}>
              <strong>Analytics:</strong> We may use analytics services to understand how our website is being used, with your consent.
            </li>
          </ul>

          <h2 style={{
            fontSize: '1.8rem',
            fontFamily: 'var(--font-display)',
            color: 'var(--color-ink)',
            marginTop: '2.5rem',
            marginBottom: '1rem',
          }}>
            How We Use Information
          </h2>

          <p style={{ marginBottom: '1.5rem' }}>
            We use the information we collect to:
          </p>

          <ul style={{ marginBottom: '1.5rem', paddingLeft: '1.5rem' }}>
            <li style={{ marginBottom: '0.5rem' }}>Provide, maintain, and improve our services</li>
            <li style={{ marginBottom: '0.5rem' }}>Analyze and understand how our website is used</li>
            <li style={{ marginBottom: '0.5rem' }}>Develop new features and services</li>
            <li style={{ marginBottom: '0.5rem' }}>Communicate with you about our services</li>
          </ul>

          <h2 style={{
            fontSize: '1.8rem',
            fontFamily: 'var(--font-display)',
            color: 'var(--color-ink)',
            marginTop: '2.5rem',
            marginBottom: '1rem',
          }}>
            Cookies
          </h2>

          <p style={{ marginBottom: '1.5rem' }}>
            We use cookies to enhance your experience on our website. You can choose to accept all cookies, 
            essential cookies only, or manage your preferences through our cookie consent banner.
          </p>

          <p style={{ marginBottom: '1.5rem' }}>
            <strong>Essential Cookies:</strong> Required for the website to function properly.
          </p>
          
          <p style={{ marginBottom: '1.5rem' }}>
            <strong>Analytics Cookies:</strong> Help us understand how visitors interact with our website. 
            These are optional and require your consent.
          </p>

          <h2 style={{
            fontSize: '1.8rem',
            fontFamily: 'var(--font-display)',
            color: 'var(--color-ink)',
            marginTop: '2.5rem',
            marginBottom: '1rem',
          }}>
            Data Security
          </h2>

          <p style={{ marginBottom: '1.5rem' }}>
            We take reasonable measures to protect your information from unauthorized access, use, or disclosure. 
            However, no internet transmission is completely secure, so we cannot guarantee absolute security.
          </p>

          <h2 style={{
            fontSize: '1.8rem',
            fontFamily: 'var(--font-display)',
            color: 'var(--color-ink)',
            marginTop: '2.5rem',
            marginBottom: '1rem',
          }}>
            Third-Party Services
          </h2>

          <p style={{ marginBottom: '1.5rem' }}>
            Our website may contain links to third-party websites or integrate with third-party services. 
            We are not responsible for the privacy practices of these third-party services.
          </p>

          <h2 style={{
            fontSize: '1.8rem',
            fontFamily: 'var(--font-display)',
            color: 'var(--color-ink)',
            marginTop: '2.5rem',
            marginBottom: '1rem',
          }}>
            Your Rights
          </h2>

          <p style={{ marginBottom: '1.5rem' }}>
            You have the right to:
          </p>

          <ul style={{ marginBottom: '1.5rem', paddingLeft: '1.5rem' }}>
            <li style={{ marginBottom: '0.5rem' }}>Access your personal information</li>
            <li style={{ marginBottom: '0.5rem' }}>Correct inaccurate information</li>
            <li style={{ marginBottom: '0.5rem' }}>Request deletion of your information</li>
            <li style={{ marginBottom: '0.5rem' }}>Object to processing of your information</li>
            <li style={{ marginBottom: '0.5rem' }}>Withdraw consent at any time</li>
          </ul>

          <h2 style={{
            fontSize: '1.8rem',
            fontFamily: 'var(--font-display)',
            color: 'var(--color-ink)',
            marginTop: '2.5rem',
            marginBottom: '1rem',
          }}>
            Contact Us
          </h2>

          <p style={{ marginBottom: '1.5rem' }}>
            If you have any questions about this Privacy Policy, please contact us at:
          </p>

          <p style={{ marginBottom: '1.5rem' }}>
            <strong>Email:</strong> privacy@denot.app<br />
            <strong>Website:</strong> <a href="https://denot.app" style={{ color: 'var(--color-ink)' }}>denot.app</a>
          </p>

          <div style={{
            marginTop: '3rem',
            paddingTop: '2rem',
            borderTop: '1px solid var(--color-rule)',
            fontSize: '0.9rem',
            color: 'var(--color-ash)',
            fontFamily: 'var(--font-sans)',
          }}>
            <p>
              This privacy policy is subject to change without notice. Please check back periodically for updates.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
