import React from 'react'
import { motion } from 'framer-motion'
import { Check, Star, Zap, Crown, ArrowLeft } from 'lucide-react'
import { Button } from '../ui/Button'
import { Card, CardContent, CardHeader } from '../ui/Card'

interface PricingPageProps {
  onBack: () => void
}

export const PricingPage: React.FC<PricingPageProps> = ({ onBack }) => {
  const plans = [
    {
      name: 'Free',
      price: '$0',
      period: 'forever',
      description: 'Perfect for getting started with travel savings',
      icon: Star,
      color: 'text-gray-600',
      bgColor: 'bg-gray-50',
      borderColor: 'border-gray-200',
      features: [
        'Create up to 3 trip goals',
        'Basic savings tracking',
        'Manual fund deposits',
        'Trip planning tools',
        'Basic destination research',
        'Email support'
      ],
      limitations: [
        'Limited to 3 active trips',
        'No auto-save features',
        'Basic AI recommendations'
      ]
    },
    {
      name: 'Pro',
      price: '$5',
      period: 'per month',
      description: 'Advanced features for serious travelers',
      icon: Zap,
      color: 'text-purple-600',
      bgColor: 'bg-purple-50',
      borderColor: 'border-purple-500',
      popular: true,
      features: [
        'Unlimited trip goals',
        'Auto-save functionality',
        'Advanced AI trip planning',
        'Real-time price tracking',
        'Group trip management',
        'Bank account integration',
        'Detailed analytics & insights',
        'Priority email support',
        'Custom savings strategies',
        'Travel deal notifications'
      ]
    },
    {
      name: 'Agency',
      price: '$25',
      period: 'per month',
      description: 'For travel agencies and tour operators',
      icon: Crown,
      color: 'text-orange-600',
      bgColor: 'bg-orange-50',
      borderColor: 'border-orange-500',
      features: [
        'Everything in Pro',
        'Create guided tour packages',
        'Client management dashboard',
        'Commission tracking',
        'White-label options',
        'API access',
        'Advanced reporting',
        'Dedicated account manager',
        'Custom integrations',
        'Priority phone support'
      ]
    }
  ]

  const faqs = [
    {
      question: 'Can I change my plan anytime?',
      answer: 'Yes! You can upgrade or downgrade your plan at any time. Changes take effect immediately, and we\'ll prorate any charges.'
    },
    {
      question: 'What happens to my data if I cancel?',
      answer: 'Your trip data remains accessible for 30 days after cancellation. You can export your data anytime during this period.'
    },
    {
      question: 'Do you offer refunds?',
      answer: 'We offer a 30-day money-back guarantee for all paid plans. If you\'re not satisfied, we\'ll refund your payment.'
    },
    {
      question: 'Is my financial data secure?',
      answer: 'Absolutely. We use bank-level encryption and never store sensitive financial information. All transactions are processed securely.'
    },
    {
      question: 'Can I use Targett for business travel?',
      answer: 'Yes! Our Pro and Agency plans include features specifically designed for business travel and expense management.'
    }
  ]

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b border-gray-200 px-4 py-4">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <button
            onClick={onBack}
            className="flex items-center gap-2 text-gray-600 hover:text-gray-900"
          >
            <ArrowLeft className="w-5 h-5" />
            Back to Home
          </button>
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-black rounded-lg flex items-center justify-center">
              <Star className="h-4 w-4 text-white" />
            </div>
            <span className="text-xl font-bold text-black">Targett</span>
          </div>
        </div>
      </div>

      <main className="max-w-7xl mx-auto px-4 py-12">
        {/* Hero Section */}
        <div className="text-center mb-16">
          <motion.h1
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-4xl lg:text-5xl font-bold text-gray-900 mb-6"
          >
            Simple, Transparent Pricing
          </motion.h1>
          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="text-xl text-gray-600 max-w-3xl mx-auto"
          >
            Start free and upgrade as your travel dreams grow. No hidden fees, cancel anytime.
          </motion.p>
        </div>

        {/* Pricing Cards */}
        <div className="grid lg:grid-cols-3 gap-8 mb-16">
          {plans.map((plan, index) => {
            const Icon = plan.icon
            return (
              <motion.div
                key={plan.name}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.1 }}
                className="relative"
              >
                {plan.popular && (
                  <div className="absolute -top-4 left-1/2 transform -translate-x-1/2">
                    <span className="bg-purple-600 text-white px-4 py-1 rounded-full text-sm font-medium">
                      Most Popular
                    </span>
                  </div>
                )}
                
                <Card className={`h-full ${plan.popular ? 'ring-2 ring-purple-500 shadow-xl' : 'shadow-lg'}`}>
                  <CardHeader className={`text-center ${plan.bgColor} border-b ${plan.borderColor}`}>
                    <div className={`w-12 h-12 ${plan.bgColor} rounded-xl flex items-center justify-center mx-auto mb-4`}>
                      <Icon className={`h-6 w-6 ${plan.color}`} />
                    </div>
                    <h3 className="text-2xl font-bold text-gray-900">{plan.name}</h3>
                    <div className="mt-4">
                      <span className="text-4xl font-bold text-gray-900">{plan.price}</span>
                      <span className="text-gray-600 ml-2">/{plan.period}</span>
                    </div>
                    <p className="text-gray-600 mt-2">{plan.description}</p>
                  </CardHeader>
                  
                  <CardContent className="p-6">
                    <ul className="space-y-3 mb-8">
                      {plan.features.map((feature, featureIndex) => (
                        <li key={featureIndex} className="flex items-start gap-3">
                          <Check className="h-5 w-5 text-green-500 mt-0.5 flex-shrink-0" />
                          <span className="text-gray-700">{feature}</span>
                        </li>
                      ))}
                    </ul>

                    {plan.limitations && (
                      <div className="mb-6">
                        <h4 className="text-sm font-medium text-gray-900 mb-2">Limitations:</h4>
                        <ul className="space-y-1">
                          {plan.limitations.map((limitation, limitIndex) => (
                            <li key={limitIndex} className="text-sm text-gray-500">
                              • {limitation}
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                    
                    <Button
                      className={`w-full ${
                        plan.popular
                          ? 'bg-purple-600 hover:bg-purple-700 text-white'
                          : plan.name === 'Free'
                          ? 'bg-gray-600 hover:bg-gray-700 text-white'
                          : 'bg-orange-600 hover:bg-orange-700 text-white'
                      }`}
                    >
                      {plan.name === 'Free' ? 'Get Started Free' : `Start ${plan.name} Plan`}
                    </Button>
                  </CardContent>
                </Card>
              </motion.div>
            )
          })}
        </div>

        {/* Features Comparison */}
        <div className="mb-16">
          <h2 className="text-3xl font-bold text-center text-gray-900 mb-8">
            Compare Features
          </h2>
          
          <div className="overflow-x-auto">
            <table className="w-full bg-white rounded-lg shadow-lg">
              <thead>
                <tr className="border-b border-gray-200">
                  <th className="text-left p-6 font-semibold text-gray-900">Features</th>
                  <th className="text-center p-6 font-semibold text-gray-900">Free</th>
                  <th className="text-center p-6 font-semibold text-purple-600 bg-purple-50">Pro</th>
                  <th className="text-center p-6 font-semibold text-orange-600">Agency</th>
                </tr>
              </thead>
              <tbody>
                {[
                  { feature: 'Trip Goals', free: '3', pro: 'Unlimited', agency: 'Unlimited' },
                  { feature: 'Auto-save', free: '✗', pro: '✓', agency: '✓' },
                  { feature: 'AI Planning', free: 'Basic', pro: 'Advanced', agency: 'Advanced' },
                  { feature: 'Group Trips', free: '✗', pro: '✓', agency: '✓' },
                  { feature: 'Bank Integration', free: '✗', pro: '✓', agency: '✓' },
                  { feature: 'Analytics', free: 'Basic', pro: 'Detailed', agency: 'Advanced' },
                  { feature: 'API Access', free: '✗', pro: '✗', agency: '✓' },
                  { feature: 'White-label', free: '✗', pro: '✗', agency: '✓' }
                ].map((row, index) => (
                  <tr key={index} className="border-b border-gray-100">
                    <td className="p-6 font-medium text-gray-900">{row.feature}</td>
                    <td className="p-6 text-center text-gray-600">{row.free}</td>
                    <td className="p-6 text-center text-purple-600 bg-purple-50">{row.pro}</td>
                    <td className="p-6 text-center text-orange-600">{row.agency}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* FAQ Section */}
        <div className="mb-16">
          <h2 className="text-3xl font-bold text-center text-gray-900 mb-8">
            Frequently Asked Questions
          </h2>
          
          <div className="max-w-3xl mx-auto space-y-6">
            {faqs.map((faq, index) => (
              <motion.div
                key={index}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.1 }}
              >
                <Card>
                  <CardContent className="p-6">
                    <h3 className="font-semibold text-gray-900 mb-2">{faq.question}</h3>
                    <p className="text-gray-600">{faq.answer}</p>
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </div>
        </div>

        {/* CTA Section */}
        <div className="text-center bg-black text-white rounded-2xl p-12">
          <h2 className="text-3xl font-bold mb-4">
            Ready to Start Your Travel Journey?
          </h2>
          <p className="text-xl text-gray-300 mb-8 max-w-2xl mx-auto">
            Join thousands of travelers who are already saving for their dream trips with Targett.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Button className="bg-white text-black hover:bg-gray-100">
              Start Free Trial
            </Button>
            <Button variant="outline" className="border-white text-white hover:bg-white hover:text-black">
              Contact Sales
            </Button>
          </div>
        </div>
      </main>
    </div>
  )
}