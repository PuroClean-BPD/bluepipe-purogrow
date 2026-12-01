import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import AuditCTASection from "@/components/AuditCTASection";
import SectionWrapper from "@/components/SectionWrapper";
import { Button } from "@/components/ui/button";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import {
  Check,
  ArrowRight,
  Search,
  Globe,
  Star,
  MapPin,
  FileText,
  Link2,
  Megaphone,
  MousePointerClick,
  ShieldCheck,
  BarChart3,
  MessageSquare,
  Share2,
  Heart,
  TrendingUp,
  Target,
  DollarSign,
  Rocket,
  Users,
  Building2,
  Sparkles,
  ArrowDown,
  Compass,
  Zap,
} from "lucide-react";

import { seoTiers, seoComparisonGroups } from "@/lib/seoPricing";

/* ─── SOCIAL MEDIA DATA ─── */
const socialTiers = [
  { name: "Presence", posts: 10, price: 350, icon: MessageSquare },
  { name: "Growth", posts: 15, price: 450, icon: TrendingUp },
  { name: "Authority", posts: 20, price: 550, icon: Star },
];

const fmt = (n: number) => `$${n.toLocaleString("en-US")}`;

/* ─── COMPONENT ─── */
const Pricing = () => {
  return (
    <div className="min-h-screen">
      <Navbar />

      {/* ── HEADER ── */}
      <section className="page-header">
        <div className="container-main text-center">
          <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }}>
            <p className="section-label">Pricing</p>
            <h1 className="font-bold mb-5" style={{ color: "hsl(var(--dark-surface-foreground))" }}>
              Marketing Packages Built for PuroClean
            </h1>
            <p className="section-description-dark mx-auto">
              Transparent pricing designed for franchise owners. No hidden fees — just clear, results-driven marketing
              services.
            </p>
          </motion.div>
        </div>
      </section>

      {/* ═══════════════════════════════════════════ */}
      {/* SECTION 1 — GBP + SEO PACKAGES            */}
      {/* ═══════════════════════════════════════════ */}
      <SectionWrapper>
        <div className="text-center mb-14">
          <div className="inline-flex items-center gap-2 rounded-full bg-primary/10 px-4 py-1.5 text-xs font-semibold text-primary mb-4">
            <Search size={14} />
            Section 1
          </div>
          <h2 className="text-foreground font-bold mb-3">Google Business Profile &amp; SEO Packages</h2>
          <p className="text-muted-foreground max-w-2xl mx-auto text-sm lg:text-base leading-relaxed">
            Every package is built on deliverables, not keyword counts: real content, real authority signals, and a Google Business Profile that works every day.
          </p>
        </div>

        <div className="relative max-w-4xl mx-auto mb-10 grid grid-cols-4 gap-2 text-center text-xs sm:text-sm font-semibold text-muted-foreground" aria-label="Package progression">
          <div className="absolute top-3 inset-x-8 border-t border-border" aria-hidden="true" />
          {["Foundation", "Growth", "Acceleration", "Domination"].map((step, i) => (
            <div key={step} className="relative flex flex-col items-center gap-2">
              <span className={`w-6 h-6 rounded-full border flex items-center justify-center text-xs ${i === 2 ? "bg-primary text-primary-foreground border-primary" : "bg-background border-border"}`}>{i + 1}</span>
              <span>{step}</span>
            </div>
          ))}
        </div>

        <div className="seo-pricing-grid grid auto-rows-fr md:grid-cols-2 xl:grid-cols-4 gap-6 mx-auto">
          {seoTiers.map((tier) => (
            <article key={tier.name} aria-label={`${tier.name} package`}
              className={`seo-tier rounded-2xl border flex flex-col min-w-0 relative ${tier.featured ? "seo-tier-featured order-first md:order-none border-primary bg-card text-card-foreground" : tier.premium ? "seo-tier-premium order-none bg-dark-surface text-dark-surface-foreground border-dark-surface-muted" : "order-none bg-card text-card-foreground " + (tier.previous ? "border-primary/30" : "border-border")}`}>
              {tier.featured && <div className="absolute -top-3 left-1/2 -translate-x-1/2 rounded-full px-4 py-1 bg-primary text-primary-foreground text-xs font-bold whitespace-nowrap border border-primary-foreground/30">Most Popular</div>}
              <div className={`p-5 pt-7 rounded-t-2xl min-h-[106px] ${tier.featured ? "bg-pricing-brand text-primary-foreground" : tier.previous && !tier.premium ? "bg-primary/5" : ""}`}>
                <h3 className="font-bold text-xl tracking-normal mb-1">{tier.name}</h3>
                <p className={`text-xs ${tier.featured || tier.premium ? "opacity-90" : "text-muted-foreground"}`}>{tier.tagline}</p>
              </div>
              <div className="p-5 flex flex-col flex-1">
                {tier.premium && <span className="text-premium-accent text-xs font-bold mb-3">Maximum Visibility</span>}
                <div className="flex items-baseline gap-1 mb-2">
                  <span className="text-4xl font-bold">{fmt(tier.monthly)}</span>
                  <span className={`text-sm ${tier.premium ? "opacity-80" : "text-muted-foreground"}`}>/mo</span>
                </div>
                <p className={`text-xs mb-5 ${tier.premium ? "opacity-80" : "text-muted-foreground"}`}>
                  {fmt(tier.buildFee)} one-time build fee · First month {fmt(tier.firstMonth)}
                </p>
                {tier.previous && <p className="text-sm font-semibold mb-4">Everything in {tier.previous}, plus:</p>}
                <ul className="space-y-3 mb-7 flex-1">
                  {tier.features.map((feature) => (
                    <li key={feature} className="flex items-start gap-2 text-sm leading-relaxed">
                      <Check size={16} aria-hidden="true" className={`shrink-0 mt-1 ${tier.premium ? "text-premium-accent" : "text-primary"}`} />
                      <span>{feature.split(/(\d+\+?(?:\/mo)?)/g).map((part, i) => /\d/.test(part) ? <strong key={i}>{part}</strong> : part)}</span>
                    </li>
                  ))}
                </ul>
                <Button variant={tier.featured ? "default" : "secondary-pill"} size="lg" className={`w-full px-3 rounded-full mt-auto ${tier.featured ? "bg-pricing-brand hover:bg-pricing-brand/90" : ""}`} asChild>
                  <Link to="/free-audit">Get Your Free Audit <ArrowRight size={16} /></Link>
                </Button>
              </div>
            </article>
          ))}
        </div>

        <div className="mt-16 border-y border-border">
          <div className="py-6">
            <h3 className="text-lg font-bold text-foreground tracking-normal">Compare GBP &amp; SEO Packages</h3>
          </div>
          <div className="overflow-x-auto" role="region" aria-label="SEO package comparison" tabIndex={0}>
            <table className="w-full min-w-[760px] table-fixed text-sm border-separate border-spacing-0">
              <thead>
                <tr>
                  <th className="sticky left-0 z-20 bg-secondary text-left p-4 font-semibold text-foreground w-[200px] sm:w-[280px]">Feature</th>
                  {seoTiers.map(t => <th key={t.name} className={`p-4 text-center font-semibold text-foreground ${t.featured ? "bg-primary/10" : "bg-secondary"}`}>{t.name.replace(" SEO", "")}</th>)}
                </tr>
              </thead>
              {seoComparisonGroups.map(group => (
                <tbody key={group.category}>
                  <tr><th scope="rowgroup" className="sticky left-0 z-10 bg-secondary px-4 py-2 text-left text-xs font-bold text-muted-foreground">{group.category}</th>{seoTiers.map(t => <td key={t.name} className={t.featured ? "bg-primary/10" : "bg-secondary"} />)}</tr>
                  {group.rows.map(row => (
                    <tr key={row.label}>
                      <th scope="row" className="sticky left-0 z-10 bg-card border-b border-border py-3 px-4 text-left text-foreground font-medium">{row.label}</th>
                      {row.values.map((v, i) => (
                        <td key={i} className={`text-center py-3 px-4 border-b border-border ${i === 2 ? "bg-primary/5" : "bg-card"}`}>
                          {v === true ? <><Check size={16} aria-hidden="true" className="text-primary mx-auto" /><span className="sr-only">Included</span></> : v === false ? <span className="text-muted-foreground" aria-label="Not included">—</span> : <span className={`text-foreground ${/\d/.test(v) ? "font-bold" : "font-medium"}`}>{v}</span>}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              ))}
            </table>
          </div>
        </div>
        <div className="text-center mt-8">
          <p className="text-muted-foreground mb-5">Not sure which package fits? Every engagement starts with a free marketing audit.</p>
          <Button variant="gradient" size="lg" asChild><Link to="/free-audit">Get Your Free Marketing Audit <ArrowRight size={16} /></Link></Button>
        </div>
      </SectionWrapper>




      {/* ═══════════════════════════════════════════ */}
      {/* SECTION 2 — SOCIAL MEDIA                   */}
      {/* ═══════════════════════════════════════════ */}
      <SectionWrapper className="bg-secondary/40">
        <div className="text-center mb-14">
          <div className="inline-flex items-center gap-2 rounded-full bg-primary/10 px-4 py-1.5 text-xs font-semibold text-primary mb-4">
            <Share2 size={14} />
            Section 2
          </div>
          <h2 className="text-foreground font-bold mb-3">Social Media Management</h2>
          <p className="text-muted-foreground max-w-2xl mx-auto text-sm lg:text-base leading-relaxed">
            Consistent social media content builds brand credibility, supports SEO visibility, and drives community
            engagement — keeping your franchise top-of-mind in your local market.
          </p>
        </div>

        <div className="grid sm:grid-cols-3 gap-5 max-w-3xl mx-auto">
          {socialTiers.map((tier, i) => {
            const Icon = tier.icon;
            return (
              <motion.div
                key={tier.name}
                className="rounded-2xl p-6 border card-elevated flex flex-col text-center"
                initial={{ opacity: 0, y: 8 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.4, delay: i * 0.08 }}
              >
                <div className="w-11 h-11 rounded-xl bg-primary/10 flex items-center justify-center mx-auto mb-4">
                  <Icon size={20} className="text-primary" />
                </div>
                <h3 className="text-base font-bold text-foreground mb-1">Social Media {tier.name}</h3>
                <p className="text-xs text-muted-foreground mb-5">{tier.posts} posts per month</p>
                <div className="flex items-baseline gap-1 justify-center mb-6">
                  <span className="text-3xl font-bold text-foreground">${tier.price}</span>
                  <span className="text-muted-foreground text-sm">/mo</span>
                </div>

                <Button variant="secondary-pill" size="lg" className="w-full mt-auto" asChild>
                  <Link to="/free-audit">
                    Get Started
                    <ArrowRight size={16} className="ml-1" />
                  </Link>
                </Button>
              </motion.div>
            );
          })}
        </div>
      </SectionWrapper>

      {/* ═══════════════════════════════════════════ */}
      {/* SECTION 3 — GOOGLE ADS + LSA               */}
      {/* ═══════════════════════════════════════════ */}
      <SectionWrapper>
        <div className="text-center mb-14">
          <div className="inline-flex items-center gap-2 rounded-full bg-primary/10 px-4 py-1.5 text-xs font-semibold text-primary mb-4">
            <MousePointerClick size={14} />
            Section 3
          </div>
          <h2 className="text-foreground font-bold mb-3">Google Ads &amp; Local Service Ads Management</h2>
          <p className="text-muted-foreground max-w-2xl mx-auto text-sm lg:text-base leading-relaxed">
            Drive immediate leads with managed pay-per-click and Local Service Ads — optimized, monitored, and refined
            every month.
          </p>
        </div>

        <motion.div
          className="max-w-xl mx-auto rounded-2xl border card-elevated p-8"
          initial={{ opacity: 0, y: 8 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.4 }}
        >
          <div className="flex items-center gap-3 mb-6">
            <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center">
              <Target size={22} className="text-primary" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-foreground">Managed Google Ads + LSA</h3>
              <p className="text-xs text-muted-foreground">Full-service paid advertising management</p>
            </div>
          </div>

          <ul className="space-y-2.5 mb-8">
            {[
              "Google Ads campaign management",
              "Google Local Service Ads management",
              "Keyword targeting & bid optimization",
              "Ad copy management",
              "Lead quality monitoring",
              "Local Service Ads verification support",
              "Invalid lead dispute management",
            ].map((f) => (
              <li key={f} className="flex items-start gap-2.5 text-sm text-foreground">
                <Check size={15} className="text-primary shrink-0 mt-0.5" />
                {f}
              </li>
            ))}
          </ul>

          <div className="rounded-xl bg-secondary/60 p-5 mb-7">
            <div className="flex items-baseline gap-1 mb-1">
              <span className="text-3xl font-bold text-foreground">$600</span>
              <span className="text-muted-foreground text-sm">/mo</span>
            </div>
            <p className="text-xs text-muted-foreground mb-2">
              $400 one-time build fee · First month $1,000 + ad spend
            </p>
            <p className="text-xs text-muted-foreground">
              Google ad spend is paid directly to Google and is separate from management fees.
            </p>
          </div>

          <Button variant="gradient" size="lg" className="w-full" asChild>
            <Link to="/free-audit">
              Get Your Free Marketing Audit
              <ArrowRight size={16} className="ml-1" />
            </Link>
          </Button>
        </motion.div>
      </SectionWrapper>

      {/* ── BOTTOM CTA ── */}
      <AuditCTASection />
      <Footer />
    </div>
  );
};

export default Pricing;
