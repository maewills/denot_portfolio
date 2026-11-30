import { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Terms of Service - Denot",
  description: "Terms of service for Denot website and services.",
  alternates: { canonical: "/terms" },
};

export default function TermsOfService() {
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
          Terms of Service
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

          <p style={{ marginBottom: '1.5rem' }}>
            Welcome to Denot. These Terms of Service govern your use of our website and services. 
            By accessing or using our services, you agree to be bound by these terms.
          </p>

          <h2 style={{
            fontSize: '1.8rem',
            fontFamily: 'var(--font-display)',
            color: 'var(--color-ink)',
            marginTop: '2.5rem',
            marginBottom: '1rem',
          }}>
            Services
          </h2>
          
          <p style={{ marginBottom: '1.5rem' }}>
            Denot provides digital design, development, and consulting services. We reserve the right 
            to modify, suspend, or discontinue any service at any time without notice.
          </p>

          <h2 style={{
            fontSize: '1.8rem',
            fontFamily: 'var(--font-display)',
            color: 'var(--color-ink)',
            marginTop: '2.5rem',
            marginBottom: '1rem',
          }}>
            User Responsibilities
          </h2>

          <p style={{ marginBottom: '1.5rem' }}>
            As a user of our services, you agree to:
          </p>

          <ul style={{ marginBottom: '1.5rem', paddingLeft: '1.5rem' }}>
            <li style={{ marginBottom: '0.5rem' }}>Use our services for lawful purposes only</li>
            <li style={{ marginBottom: '0.5rem' }}>Not attempt to gain unauthorized access to our systems</li>
            <li style={{ marginBottom: '0.5rem' }}>Not interfere with or disrupt our services</li>
            <li style={{ marginBottom: '0.5rem' }}>Respect intellectual property rights</li>
            <li style={{ marginBottom: '0.5rem' }}>Provide accurate information when required</li>
          </ul>

          <h2 style={{
            fontSize: '1.8rem',
            fontFamily: 'var(--font-display)',
            color: 'var(--color-ink)',
            marginTop: '2.5rem',
            marginBottom: '1rem',
          }}>
            Intellectual Property
          </h2>

          <p style={{ marginBottom: '1.5rem' }}>
            All content, designs, and materials on our website are owned by Denot or our licensors 
            and are protected by intellectual property laws. You may not use, reproduce, or distribute 
            our content without prior written permission.
          </p>

          <h2 style={{
            fontSize: '1.8rem',
            fontFamily: 'var(--font-display)',
            color: 'var(--color-ink)',
            marginTop: '2.5rem',
            marginBottom: '1rem',
          }}>
            Client Work
          </h2>

          <p style={{ marginBottom: '1.5rem' }}>
            For client projects, we maintain ownership of all intellectual property rights until 
            full payment is received. Upon completion and payment, rights are transferred as specified 
            in individual project agreements.
          </p>

          <h2 style={{
            fontSize: '1.8rem',
            fontFamily: 'var(--font-display)',
            color: 'var(--color-ink)',
            marginTop: '2.5rem',
            marginBottom: '1rem',
          }}>
            Limitation of Liability
          </h2>

          <p style={{ marginBottom: '1.5rem' }}>
            To the fullest extent permitted by law, Denot shall not be liable for any indirect, 
            incidental, special, or consequential damages arising from your use of our services.
          </p>

          <h2 style={{
            fontSize: '1.8rem',
            fontFamily: 'var(--font-display)',
            color: 'var(--color-ink)',
            marginTop: '2.5rem',
            marginBottom: '1rem',
          }}>
            Privacy
          </h2>

          <p style={{ marginBottom: '1.5rem' }}>
            Your privacy is important to us. Please review our Privacy Policy to understand how we 
            collect, use, and protect your information.
          </p>

          <h2 style={{
            fontSize: '1.8rem',
            fontFamily: 'var(--font-display)',
            color: 'var(--color-ink)',
            marginTop: '2.5rem',
            marginBottom: '1rem',
          }}>
            Termination
          </h2>

          <p style={{ marginBottom: '1.5rem' }}>
            We may terminate or suspend your access to our services at any time, with or without 
            cause, without prior notice.
          </p>

          <h2 style={{
            fontSize: '1.8rem',
            fontFamily: 'var(--font-display)',
            color: 'var(--color-ink)',
            marginTop: '2.5rem',
            marginBottom: '1rem',
          }}>
            Changes to Terms
          </h2>

          <p style={{ marginBottom: '1.5rem' }}>
            We reserve the right to modify these terms at any time. Changes will be effective 
            immediately upon posting. Your continued use of our services constitutes acceptance 
            of any modified terms.
          </p>

          <h2 style={{
            fontSize: '1.8rem',
            fontFamily: 'var(--font-display)',
            color: 'var(--color-ink)',
            marginTop: '2.5rem',
            marginBottom: '1rem',
          }}>
            Contact Information
          </h2>

          <p style={{ marginBottom: '1.5rem' }}>
            If you have any questions about these Terms of Service, please contact us at:
          </p>

          <p style={{ marginBottom: '1.5rem' }}>
            <strong>Email:</strong> legal@denot.app<br />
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
              These terms of service are subject to change without notice. Please check back periodically for updates.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
