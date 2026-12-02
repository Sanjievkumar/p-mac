import React, { useEffect, useState, useRef } from 'react';
import { motion, useMotionValue, useSpring, useTransform } from 'framer-motion';
import { MapPin, Phone, Mail, ArrowRight, ExternalLink, CheckCircle2, AlertCircle, Loader2 } from 'lucide-react';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import { sendEnquiryEmail } from '../utils/emailService';

/* ─────────────────────────────────────────────
   3D Tilt Card Component
───────────────────────────────────────────── */
function TiltCard({ children, className }) {
  const ref = useRef(null);
  
  const x = useMotionValue(0);
  const y = useMotionValue(0);

  const mouseXSpring = useSpring(x, { stiffness: 150, damping: 20 });
  const mouseYSpring = useSpring(y, { stiffness: 150, damping: 20 });

  const rotateX = useTransform(mouseYSpring, [-0.5, 0.5], ["5deg", "-5deg"]);
  const rotateY = useTransform(mouseXSpring, [-0.5, 0.5], ["-5deg", "5deg"]);
  const glareOpacity = useTransform(mouseYSpring, [-0.5, 0.5], [0, 0.1]);
  const glareY = useTransform(mouseYSpring, [-0.5, 0.5], ["-100%", "100%"]);

  const handleMouseMove = (e) => {
    if (!ref.current) return;
    const rect = ref.current.getBoundingClientRect();
    const width = rect.width;
    const height = rect.height;
    const mouseX = e.clientX - rect.left;
    const mouseY = e.clientY - rect.top;
    
    const xPct = mouseX / width - 0.5;
    const yPct = mouseY / height - 0.5;
    
    x.set(xPct);
    y.set(yPct);
  };

  const handleMouseLeave = () => {
    x.set(0);
    y.set(0);
  };

  return (
    <motion.div
      ref={ref}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      style={{
        rotateX,
        rotateY,
        transformStyle: "preserve-3d",
        perspective: 1200
      }}
      className={`relative ${className}`}
    >
      {/* Glare Effect */}
      <motion.div 
        className="absolute inset-0 z-50 pointer-events-none rounded-[40px]"
        style={{
          opacity: glareOpacity,
          background: 'linear-gradient(to bottom, rgba(255,255,255,0.8) 0%, rgba(255,255,255,0) 100%)',
          transform: `translateY(${glareY})`
        }}
      />
      <div style={{ transform: "translateZ(30px)" }} className="h-full w-full">
        {children}
      </div>
    </motion.div>
  );
}

/* ─────────────────────────────────────────────
   Magnetic Button Component
───────────────────────────────────────────── */
function MagneticButton({ children, onClick, className = '', type = 'submit', disabled = false }) {
  const ref = useRef(null);
  const [position, setPosition] = useState({ x: 0, y: 0 });

  const handleMouse = (e) => {
    if (disabled || !ref.current) return;
    const { clientX, clientY } = e;
    const { height, width, left, top } = ref.current.getBoundingClientRect();
    const middleX = clientX - (left + width / 2);
    const middleY = clientY - (top + height / 2);
    setPosition({ x: middleX * 0.3, y: middleY * 0.3 });
  };

  const reset = () => {
    setPosition({ x: 0, y: 0 });
  };

  return (
    <motion.button
      ref={ref}
      type={type}
      disabled={disabled}
      onMouseMove={handleMouse}
      onMouseLeave={reset}
      animate={{ x: position.x, y: position.y }}
      transition={{ type: "spring", stiffness: 150, damping: 15, mass: 0.1 }}
      onClick={onClick}
      className={className}
    >
      {children}
    </motion.button>
  );
}

/* ─────────────────────────────────────────────
   Floating Label Input Component (Light Theme)
───────────────────────────────────────────── */
function FloatingInput({ type, id, label, value, onChange, disabled = false, required = true, isTextarea = false }) {
  return (
    <div className="relative z-0 w-full group">
      {isTextarea ? (
        <textarea
          name={id}
          id={id}
          value={value}
          onChange={onChange}
          disabled={disabled}
          className="block py-3 px-0 w-full text-lg text-[#0a0a0a] bg-transparent border-0 border-b-2 border-slate-200 appearance-none focus:outline-none focus:ring-0 focus:border-[#E31E24] peer resize-none transition-colors duration-300 disabled:opacity-60"
          placeholder=" "
          required={required}
          rows="3"
        />
      ) : (
        <input
          type={type}
          name={id}
          id={id}
          value={value}
          onChange={onChange}
          disabled={disabled}
          className="block py-3 px-0 w-full text-lg text-[#0a0a0a] bg-transparent border-0 border-b-2 border-slate-200 appearance-none focus:outline-none focus:ring-0 focus:border-[#E31E24] peer transition-colors duration-300 disabled:opacity-60"
          placeholder=" "
          required={required}
        />
      )}
      <label
        htmlFor={id}
        className="peer-focus:font-bold absolute text-sm text-slate-400 duration-300 transform -translate-y-6 scale-75 top-3 -z-10 origin-[0] peer-focus:left-0 peer-focus:text-[#E31E24] peer-placeholder-shown:scale-100 peer-placeholder-shown:translate-y-0 peer-focus:scale-75 peer-focus:-translate-y-6"
      >
        {label}
      </label>
    </div>
  );
}

const SUBJECT_LABELS = {
  sales: 'Sales Inquiry',
  support: 'Technical Support',
  amc: 'AMC & Lifecycle Support',
  other: 'General Inquiry',
};

/* ─────────────────────────────────────────────
   Main Contact Page
───────────────────────────────────────────── */
export default function Contact() {
  const [formData, setFormData] = useState({
    firstName: '',
    mobileNumber: '',
    emailAddress: '',
    subject: '',
    message: '',
    honeypot: '',
  });
  const [submitStatus, setSubmitStatus] = useState('idle'); // 'idle' | 'submitting' | 'success' | 'error'
  const [errorMessage, setErrorMessage] = useState('');

  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  const handleFieldChange = (field) => (e) => {
    setFormData((prev) => ({ ...prev, [field]: e.target.value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submitStatus === 'submitting') return;

    setSubmitStatus('submitting');
    setErrorMessage('');

    const subjectLabel = SUBJECT_LABELS[formData.subject] || 'Website Inquiry';

    try {
      await sendEnquiryEmail({
        subject: `[Promac Website] ${subjectLabel} - ${formData.firstName.trim()}`,
        replyTo: formData.emailAddress.trim(),
        honeypot: formData.honeypot,
        payload: {
          Name: formData.firstName.trim(),
          Phone: formData.mobileNumber.trim(),
          Email: formData.emailAddress.trim(),
          Subject: subjectLabel,
          Message: formData.message.trim(),
          Source: 'Contact Us Page',
        },
      });

      setSubmitStatus('success');
      setFormData({
        firstName: '',
        mobileNumber: '',
        emailAddress: '',
        subject: '',
        message: '',
        honeypot: '',
      });
    } catch (err) {
      setSubmitStatus('error');
      setErrorMessage(
        err.message ||
          'Failed to send enquiry. Please email senthil@promactech.com directly.'
      );
    }
  };

  // Framer Motion Variants for Staggered Form Entrance
  const containerVariants = {
    hidden: { opacity: 0 },
    show: {
      opacity: 1,
      transition: { staggerChildren: 0.1, delayChildren: 0.4 }
    }
  };

  const itemVariants = {
    hidden: { opacity: 0, y: 20 },
    show: { opacity: 1, y: 0, transition: { type: "spring", stiffness: 100 } }
  };

  return (
    <div className="w-full min-h-screen bg-[#fafafa] font-display flex flex-col">
      <Navbar />

      {/* ══════════════════════════════════════════
          HERO SECTION
      ══════════════════════════════════════════ */}
      <section className="relative w-full pt-44 pb-32 px-6 lg:px-12 flex flex-col items-center overflow-hidden">
        
        {/* Ambient blobs */}
        <div className="absolute top-0 right-0 w-[600px] h-[600px] bg-[#E31E24]/[0.04] rounded-full blur-[180px] -mr-40 -mt-40 pointer-events-none" />
        <div className="absolute bottom-0 left-0 w-[500px] h-[500px] bg-[#0B4F8A]/[0.03] rounded-full blur-[160px] -ml-40 -mb-40 pointer-events-none" />

        {/* Blueprint Grid Watermark */}
        <div
          className="absolute inset-0 pointer-events-none opacity-[0.2] animate-grid"
          style={{
            backgroundImage:
              'linear-gradient(#3b82f6 1px, transparent 1px), linear-gradient(90deg, #3b82f6 1px, transparent 1px)',
            backgroundSize: '48px 48px',
          }}
          aria-hidden="true"
        />

        <div className="max-w-[1200px] w-full relative z-10 text-center">
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.8 }}
            className="mb-6"
          >
            <span className="text-[#E31E24] font-bold text-xs md:text-sm tracking-[0.25em] uppercase bg-[#E31E24]/5 px-6 py-2 rounded-full border border-[#E31E24]/10 shadow-[0_0_20px_rgba(227,30,36,0.1)] inline-flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-[#E31E24] animate-pulse" /> Reach Out
            </span>
          </motion.div>
          <motion.h1
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
            className="text-6xl md:text-8xl lg:text-[100px] font-black tracking-tighter text-[#001F3F] leading-none mb-6 drop-shadow-sm"
          >
            LET'S <span className="text-[#E31E24]">CONNECT.</span>
          </motion.h1>
          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 1, delay: 0.3 }}
            className="text-lg md:text-xl text-slate-500 max-w-2xl mx-auto font-light tracking-wide"
          >
            Connect with our engineering experts to discuss turnkey solutions, equipment upgrades, or lifecycle support.
          </motion.p>
        </div>
      </section>

      {/* ══════════════════════════════════════════
          CONTACT GRID (Overlapping Asymmetrical Design)
      ══════════════════════════════════════════ */}
      <section className="relative w-full pb-32 px-6 lg:px-12 z-20" style={{ perspective: "1500px" }}>
        <div className="max-w-[1300px] mx-auto grid lg:grid-cols-12 gap-8 lg:gap-12 relative">
          
          {/* LEFT: Solid Promac Navy Info Block with 3D Tilt */}
          <TiltCard className="lg:col-span-5 h-full z-10">
            <motion.div 
              initial={{ opacity: 0, x: -40 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 1, delay: 0.2, ease: [0.16, 1, 0.3, 1] }}
              className="h-full bg-[#001F3F] rounded-[32px] sm:rounded-[40px] shadow-[0_30px_80px_rgba(0,31,63,0.2)] p-6 sm:p-10 md:p-14 text-white relative overflow-hidden flex flex-col justify-center"
            >
              {/* Secondary geometric overlay for depth */}
              <div className="absolute inset-0 opacity-5 bg-[radial-gradient(circle_at_center,rgba(255,255,255,0.8)_1px,transparent_1px)] bg-[length:24px_24px] pointer-events-none" />
              
              <div className="relative z-10 space-y-5">
                
                {/* Corporate Office Card */}
                <div className="bg-white/[0.04] p-6 sm:p-7 rounded-2xl border border-white/10 hover:border-[#E31E24]/40 transition-all duration-300">
                  <div className="flex items-center justify-between mb-3.5">
                    <div className="flex items-center gap-2">
                      <span className="w-2 h-2 rounded-full bg-[#E31E24] animate-pulse" />
                      <h3 className="text-[11px] font-extrabold tracking-[0.2em] uppercase text-[#E31E24]">
                        Corporate Office
                      </h3>
                    </div>
                    <span className="text-[10px] uppercase tracking-wider text-white/50 font-semibold bg-white/5 px-2.5 py-0.5 rounded-full border border-white/10">
                      Chennai, India
                    </span>
                  </div>

                  <h4 className="text-base sm:text-lg font-bold text-white tracking-tight mb-3">
                    Promac Technologies Pvt Ltd
                  </h4>

                  <div className="text-sm text-slate-300 font-normal leading-relaxed space-y-1 border-l-2 border-[#E31E24]/60 pl-3.5">
                    <p>Ground Floor, Door No. 5, Plot No. 33,</p>
                    <p>Sapthagiri Nagar, Inner Ring Road,</p>
                    <p>Puludivakkam, Chennai — 600 091,</p>
                    <p className="text-slate-400 text-xs font-medium pt-0.5">Tamil Nadu, India</p>
                  </div>

                  <div className="mt-4 pt-3.5 border-t border-white/5">
                    <a 
                      href="https://maps.google.com/?q=Promac+Technologies+Pvt+Ltd+Sapthagiri+Nagar+Puludivakkam+Chennai+600091" 
                      target="_blank" 
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 text-xs font-semibold text-white/80 hover:text-[#E31E24] transition-colors group/map"
                    >
                      <MapPin className="w-3.5 h-3.5 text-[#E31E24]" />
                      <span>View on Google Maps</span>
                      <ExternalLink className="w-3 h-3 text-white/40 group-hover/map:text-[#E31E24] group-hover/map:translate-x-0.5 transition-all" />
                    </a>
                  </div>
                </div>

                {/* Direct Contact */}
                <div className="bg-white/[0.04] p-5 sm:p-6 rounded-2xl border border-white/10 hover:border-[#E31E24]/40 transition-all duration-300 flex items-center gap-4 group">
                  <div className="w-11 h-11 rounded-xl bg-white/5 border border-white/10 flex items-center justify-center shrink-0 group-hover:bg-[#E31E24] transition-colors duration-300">
                    <Phone className="w-5 h-5 text-[#E31E24] group-hover:text-white transition-colors duration-300" />
                  </div>
                  <div>
                    <h3 className="text-[10px] font-bold tracking-[0.2em] uppercase text-white/50 block mb-1">
                      Direct Phone
                    </h3>
                    <a href="tel:+919566340888" className="text-lg sm:text-xl font-semibold text-white hover:text-[#E31E24] transition-colors duration-300">
                      +91 95663 40888
                    </a>
                  </div>
                </div>

                {/* Digital Contact */}
                <div className="bg-white/[0.04] p-5 sm:p-6 rounded-2xl border border-white/10 hover:border-[#E31E24]/40 transition-all duration-300 flex items-center gap-4 group">
                  <div className="w-11 h-11 rounded-xl bg-white/5 border border-white/10 flex items-center justify-center shrink-0 group-hover:bg-[#E31E24] transition-colors duration-300">
                    <Mail className="w-5 h-5 text-[#E31E24] group-hover:text-white transition-colors duration-300" />
                  </div>
                  <div className="min-w-0">
                    <h3 className="text-[10px] font-bold tracking-[0.2em] uppercase text-white/50 block mb-1">
                      Email Support
                    </h3>
                    <a href="mailto:senthil@promactech.com" className="text-sm sm:text-base font-semibold text-white hover:text-[#E31E24] transition-colors duration-300 truncate block">
                      senthil@promactech.com
                    </a>
                  </div>
                </div>

              </div>
            </motion.div>
          </TiltCard>

          {/* RIGHT: Contact Form Card with 3D Tilt */}
          <TiltCard className="lg:col-span-7 h-full z-20">
            <motion.div 
              initial={{ opacity: 0, x: 40 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 1, delay: 0.3, ease: [0.16, 1, 0.3, 1] }}
              className="h-full bg-white/80 backdrop-blur-3xl rounded-[40px] shadow-[0_40px_100px_rgba(0,0,0,0.08)] border border-white p-10 md:p-16 flex flex-col justify-center relative overflow-hidden"
            >
              {/* Subtle glass reflection inside form */}
              <div className="absolute inset-0 bg-gradient-to-br from-white/60 to-transparent pointer-events-none" />

              <div className="relative z-10 mb-12">
                <h2 className="text-4xl font-black tracking-tighter text-[#001F3F] mb-3">
                  Send an Inquiry
                </h2>
                <p className="text-slate-500 font-light tracking-wide">
                  Kindly allow <span className="text-[#E31E24] font-medium">24-48 hours</span> for the team to follow up with you.
                </p>
              </div>

              {submitStatus === 'success' ? (
                <div className="relative z-10 py-10 text-center flex flex-col items-center justify-center space-y-5">
                  <div className="w-16 h-16 rounded-full bg-emerald-50 border border-emerald-200 flex items-center justify-center">
                    <CheckCircle2 className="w-9 h-9 text-emerald-600" />
                  </div>
                  <div className="space-y-2 max-w-md">
                    <h3 className="text-2xl font-bold text-[#001F3F]">Inquiry Received</h3>
                    <p className="text-slate-600 text-sm sm:text-base text-center">
                      Thank you for reaching out. Your enquiry has been sent to our team at{' '}
                      <span className="font-semibold text-[#001F3F]">senthil@promactech.com</span>, and we will get back to you within 24–48 hours.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSubmitStatus('idle')}
                    className="inline-flex items-center gap-2 rounded-full bg-[#001F3F] px-6 py-3 text-xs font-bold tracking-widest uppercase text-white hover:bg-[#0B4F8A] transition-colors"
                  >
                    Send Another Inquiry
                  </button>
                </div>
              ) : (
                <motion.form 
                  variants={containerVariants}
                  initial="hidden"
                  animate="show"
                  className="relative z-10 space-y-8" 
                  onSubmit={handleSubmit}
                >
                  <input
                    type="text"
                    name="_honey"
                    value={formData.honeypot}
                    onChange={handleFieldChange('honeypot')}
                    className="hidden"
                    tabIndex={-1}
                    autoComplete="off"
                    aria-hidden="true"
                  />

                  <div className="grid md:grid-cols-2 gap-8 md:gap-8">
                    <motion.div variants={itemVariants} className="w-full">
                      <FloatingInput
                        type="text"
                        id="firstName"
                        label="First Name"
                        value={formData.firstName}
                        onChange={handleFieldChange('firstName')}
                        disabled={submitStatus === 'submitting'}
                      />
                    </motion.div>
                    <motion.div variants={itemVariants} className="w-full">
                      <FloatingInput
                        type="tel"
                        id="mobileNumber"
                        label="Mobile Number"
                        value={formData.mobileNumber}
                        onChange={handleFieldChange('mobileNumber')}
                        disabled={submitStatus === 'submitting'}
                      />
                    </motion.div>
                  </div>
                  
                  <motion.div variants={itemVariants} className="w-full">
                    <FloatingInput
                      type="email"
                      id="emailAddress"
                      label="Email Address"
                      value={formData.emailAddress}
                      onChange={handleFieldChange('emailAddress')}
                      disabled={submitStatus === 'submitting'}
                    />
                  </motion.div>

                  {/* Custom Styled Select Box */}
                  <motion.div variants={itemVariants} className="relative z-0 w-full group">
                    <select
                      id="subject"
                      name="subject"
                      value={formData.subject}
                      onChange={handleFieldChange('subject')}
                      disabled={submitStatus === 'submitting'}
                      className="block py-3 px-0 w-full text-lg text-[#0a0a0a] bg-transparent border-0 border-b-2 border-slate-200 appearance-none focus:outline-none focus:ring-0 focus:border-[#E31E24] peer cursor-pointer transition-colors duration-300 disabled:opacity-60"
                      required
                    >
                      <option value="" disabled className="text-slate-400">Select Subject</option>
                      <option value="sales" className="text-[#0a0a0a]">Sales Inquiry</option>
                      <option value="support" className="text-[#0a0a0a]">Technical Support</option>
                      <option value="amc" className="text-[#0a0a0a]">AMC & Lifecycle Support</option>
                      <option value="other" className="text-[#0a0a0a]">Other</option>
                    </select>
                    <label
                      htmlFor="subject"
                      className="peer-focus:font-bold absolute text-sm text-slate-400 duration-300 transform -translate-y-6 scale-75 top-3 -z-10 origin-[0] peer-focus:left-0 peer-focus:text-[#E31E24]"
                    >
                      Subject
                    </label>
                    <div className="absolute right-0 bottom-4 pointer-events-none text-slate-400 peer-focus:text-[#E31E24] transition-colors">
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7" />
                      </svg>
                    </div>
                  </motion.div>

                  <motion.div variants={itemVariants} className="w-full">
                    <FloatingInput
                      isTextarea={true}
                      id="message"
                      label="Your Message"
                      value={formData.message}
                      onChange={handleFieldChange('message')}
                      disabled={submitStatus === 'submitting'}
                    />
                  </motion.div>

                  {submitStatus === 'error' && (
                    <div className="rounded-2xl bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700 flex items-start gap-2.5 text-left">
                      <AlertCircle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
                      <div>
                        <p className="font-semibold text-left">{errorMessage}</p>
                        <p className="text-xs text-red-600 mt-1 text-left">
                          You can also email us directly at{' '}
                          <a href="mailto:senthil@promactech.com" className="underline font-semibold">
                            senthil@promactech.com
                          </a>.
                        </p>
                      </div>
                    </div>
                  )}

                  <motion.div variants={itemVariants} className="pt-6">
                    <MagneticButton
                      type="submit"
                      disabled={submitStatus === 'submitting'}
                      className="group relative w-full overflow-hidden rounded-full bg-[#E31E24] px-8 py-5 text-center font-black tracking-widest text-white uppercase transition-all hover:bg-[#c4151b] hover:shadow-[0_15px_40px_rgba(227,30,36,0.3)] focus:outline-none disabled:opacity-70 disabled:cursor-not-allowed"
                    >
                      <span className="relative z-10 flex items-center justify-center gap-3">
                        {submitStatus === 'submitting' ? (
                          <>
                            <Loader2 className="w-5 h-5 animate-spin" />
                            Sending Inquiry...
                          </>
                        ) : (
                          <>
                            Submit Inquiry
                            <ArrowRight className="w-5 h-5 group-hover:translate-x-2 transition-transform duration-300" />
                          </>
                        )}
                      </span>
                    </MagneticButton>
                  </motion.div>
                </motion.form>
              )}
            </motion.div>
          </TiltCard>
          
        </div>
      </section>

      {/* ══════════════════════════════════════════
          FOOTER
      ══════════════════════════════════════════ */}
      <Footer />
    </div>
  );
}
