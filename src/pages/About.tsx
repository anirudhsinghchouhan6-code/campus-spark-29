import { motion } from 'framer-motion';
import { GraduationCap, Users, Award, Calendar, Target, Heart } from 'lucide-react';
import { Layout } from '@/components/layout/Layout';
import heroCampus from '@/assets/hero-campus.jpg';

const features = [
  {
    icon: Calendar,
    title: 'Event Management',
    description: 'Seamless registration and ticketing for all campus events.',
  },
  {
    icon: Users,
    title: 'Community Building',
    description: 'Connect with fellow students through shared experiences.',
  },
  {
    icon: Award,
    title: 'Recognition',
    description: 'Celebrate achievements and milestones together.',
  },
  {
    icon: Target,
    title: 'Skill Development',
    description: 'Workshops and seminars for holistic growth.',
  },
];

const stats = [
  { value: '25,000+', label: 'Students' },
  { value: '500+', label: 'Events/Year' },
  { value: '50+', label: 'Clubs' },
  { value: '100+', label: 'Faculty' },
];

export default function About() {
  return (
    <Layout>
      {/* Hero Section */}
      <section className="relative py-24 overflow-hidden">
        <div className="absolute inset-0">
          <img
            src={heroCampus}
            alt="ITM SLS Baroda University"
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-primary/80" />
        </div>

        <div className="container mx-auto px-4 relative z-10">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="max-w-3xl mx-auto text-center text-primary-foreground"
          >
            <div className="w-20 h-20 rounded-2xl bg-white/20 backdrop-blur-sm flex items-center justify-center mx-auto mb-6">
              <GraduationCap className="w-10 h-10" />
            </div>
            <h1 className="font-display text-4xl md:text-5xl font-bold mb-6">
              About ITM SLS Baroda University
            </h1>
            <p className="text-lg md:text-xl opacity-90 leading-relaxed">
              A premier institution dedicated to nurturing future leaders through excellence in education, 
              innovation, and holistic development. Our campus events platform brings together students, 
              faculty, and the community.
            </p>
          </motion.div>
        </div>
      </section>

      {/* Mission Section */}
      <section className="py-16">
        <div className="container mx-auto px-4">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
            <motion.div
              initial={{ opacity: 0, x: -20 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
            >
              <h2 className="font-display text-3xl md:text-4xl font-bold text-foreground mb-6">
                Our Mission
              </h2>
              <p className="text-muted-foreground text-lg mb-6 leading-relaxed">
                To create a vibrant campus ecosystem where students can discover their passions, 
                develop their talents, and build lasting connections through meaningful events 
                and experiences.
              </p>
              <p className="text-muted-foreground text-lg leading-relaxed">
                We believe that learning extends beyond the classroom. Our events platform 
                facilitates cultural exchange, technical innovation, athletic excellence, 
                and academic enrichment.
              </p>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, x: 20 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
              className="grid grid-cols-2 gap-4"
            >
              {stats.map((stat, index) => (
                <div
                  key={stat.label}
                  className="bg-card rounded-2xl p-6 text-center border border-border"
                >
                  <p className="font-display text-3xl md:text-4xl font-bold text-primary mb-2">
                    {stat.value}
                  </p>
                  <p className="text-muted-foreground">{stat.label}</p>
                </div>
              ))}
            </motion.div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="py-16 bg-muted/30">
        <div className="container mx-auto px-4">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="text-center mb-12"
          >
            <h2 className="font-display text-3xl md:text-4xl font-bold text-foreground mb-4">
              Platform Features
            </h2>
            <p className="text-muted-foreground text-lg max-w-2xl mx-auto">
              Everything you need to stay connected with campus life
            </p>
          </motion.div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {features.map((feature, index) => (
              <motion.div
                key={feature.title}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: index * 0.1 }}
                className="bg-card rounded-2xl p-6 border border-border hover-lift"
              >
                <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center mb-4">
                  <feature.icon className="w-6 h-6 text-primary" />
                </div>
                <h3 className="font-display text-lg font-semibold text-foreground mb-2">
                  {feature.title}
                </h3>
                <p className="text-muted-foreground text-sm">{feature.description}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Values Section */}
      <section className="py-16">
        <div className="container mx-auto px-4">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="max-w-3xl mx-auto text-center"
          >
            <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center mx-auto mb-6">
              <Heart className="w-8 h-8 text-primary" />
            </div>
            <h2 className="font-display text-3xl md:text-4xl font-bold text-foreground mb-6">
              Our Core Values
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mt-10">
              <div>
                <h3 className="font-display text-xl font-semibold text-foreground mb-2">Excellence</h3>
                <p className="text-muted-foreground">Striving for the highest standards in everything we do.</p>
              </div>
              <div>
                <h3 className="font-display text-xl font-semibold text-foreground mb-2">Inclusivity</h3>
                <p className="text-muted-foreground">Creating spaces where everyone belongs and thrives.</p>
              </div>
              <div>
                <h3 className="font-display text-xl font-semibold text-foreground mb-2">Innovation</h3>
                <p className="text-muted-foreground">Embracing new ideas and creative approaches.</p>
              </div>
            </div>
          </motion.div>
        </div>
      </section>
    </Layout>
  );
}
