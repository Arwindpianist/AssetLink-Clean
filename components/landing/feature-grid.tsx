import { MapPin, WifiOff, FileCheck, Clock, Users, BarChart3 } from 'lucide-react'

const features = [
  {
    icon: MapPin,
    title: 'Geofence Hardened',
    description:
      'Staff must be physically present within 100m of the building to log work. No remote check-ins.',
  },
  {
    icon: WifiOff,
    title: 'Offline Ready',
    description:
      'Works without internet. Logs sync automatically when connection restores. Never lose data.',
  },
  {
    icon: FileCheck,
    title: 'Audit-Proof Logs',
    description:
      'Every task timestamped with location data. Export reports for AGM or compliance audits.',
  },
  {
    icon: Clock,
    title: 'Benchmark Tracking',
    description:
      'Set expected durations per zone. Flag unusually fast completions that may indicate shortcuts.',
  },
  {
    icon: Users,
    title: 'Staff Management',
    description:
      'Assign cleaners to specific buildings. Track individual performance over time.',
  },
  {
    icon: BarChart3,
    title: 'Live Dashboard',
    description:
      'Real-time feed of completed tasks. See who cleaned what, when, and how long it took.',
  },
]

export function FeatureGrid() {
  return (
    <section className="py-24 px-4">
      <div className="max-w-6xl mx-auto">
        {/* Section header */}
        <div className="text-center mb-16">
          <h2 className="text-3xl md:text-4xl font-bold mb-4">
            Proof, Not <span className="text-primary">Promises</span>
          </h2>
          <p className="text-muted-foreground max-w-xl mx-auto">
            Everything JMB and MC committees need to verify cleaning actually happened.
          </p>
        </div>

        {/* Feature grid */}
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {features.map((feature) => (
            <div
              key={feature.title}
              className="group p-6 border border-border bg-card hover:border-primary/50 transition-colors rounded"
            >
              <feature.icon className="w-10 h-10 text-primary mb-4" />
              <h3 className="text-lg font-semibold mb-2">{feature.title}</h3>
              <p className="text-muted-foreground text-sm leading-relaxed">
                {feature.description}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
