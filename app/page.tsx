'use client'

import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react'
import { callAIAgent, extractText } from '@/lib/aiAgent'
import { KnowledgeBaseUpload } from '@/components/KnowledgeBaseUpload'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
// ScrollArea available if needed: import { ScrollArea } from '@/components/ui/scroll-area'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Separator } from '@/components/ui/separator'
import { Switch } from '@/components/ui/switch'
import { Label } from '@/components/ui/label'
import {
  FiSearch, FiShoppingCart, FiHome, FiFileText, FiPackage,
  FiRefreshCw, FiPlus, FiMinus, FiTrash2, FiSend, FiX,
  FiMessageCircle, FiChevronLeft, FiCheck, FiClock,
  FiTruck, FiMapPin, FiPhone, FiUser, FiUpload,
  FiAlertCircle, FiInfo
} from 'react-icons/fi'
import {
  BiCapsule, BiFirstAid, BiBody, BiDroplet
} from 'react-icons/bi'
import {
  HiOutlineSparkles, HiOutlineShieldCheck, HiOutlineEye,
  HiOutlineLightningBolt
} from 'react-icons/hi'

// --- Constants ---
const AGENT_ID = '699960300ab3a50ca2485471'
const RAG_ID = '69996020e12ce168202fd46d'

// --- Types ---
type ScreenType = 'home' | 'product' | 'prescriptions' | 'cart' | 'orders' | 'subscriptions'

interface Product {
  id: string
  name: string
  dosageForm: string
  price: number
  category: string
  description: string
  usage: string
  warnings: string
  colorFrom: string
  colorTo: string
}

interface CartItem {
  product: Product
  quantity: number
}

interface ChatMessage {
  id: string
  role: 'user' | 'bot'
  text: string
  suggestions?: string[]
  category?: string
  timestamp: number
}

interface OrderItem {
  name: string
  qty: number
  price: number
}

interface MockOrder {
  id: string
  date: string
  items: OrderItem[]
  total: number
  status: 'confirmed' | 'packed' | 'out_for_delivery' | 'delivered'
  estimatedTime?: string
  isActive: boolean
}

interface Subscription {
  id: string
  medicineName: string
  frequency: 'Weekly' | 'Bi-Weekly' | 'Monthly'
  nextDelivery: string
  price: number
  isPaused: boolean
}

// --- Mock Data ---
const PRODUCTS: Product[] = [
  { id: '1', name: 'Paracetamol 500mg', dosageForm: 'Tablets', price: 5.99, category: 'Pain Relief', description: 'Effective pain relief and fever reducer. Each tablet contains 500mg paracetamol for fast-acting relief.', usage: 'Take 1-2 tablets every 4-6 hours as needed. Do not exceed 8 tablets in 24 hours.', warnings: 'Do not take with other paracetamol-containing products. Consult a doctor if symptoms persist.', colorFrom: 'from-emerald-400', colorTo: 'to-teal-500' },
  { id: '2', name: 'Ibuprofen 400mg', dosageForm: 'Tablets', price: 7.49, category: 'Pain Relief', description: 'Non-steroidal anti-inflammatory drug for pain, inflammation, and fever.', usage: 'Take 1 tablet every 6-8 hours with food. Maximum 3 tablets per day.', warnings: 'Not suitable for those with stomach ulcers. Take with food to reduce stomach irritation.', colorFrom: 'from-blue-400', colorTo: 'to-cyan-500' },
  { id: '3', name: 'Vitamin D3 2000IU', dosageForm: 'Softgels', price: 12.99, category: 'Vitamins & Supplements', description: 'High-strength Vitamin D3 for bone health, immune support, and overall wellbeing.', usage: 'Take 1 softgel daily with a meal.', warnings: 'Do not exceed the recommended dose. Consult your doctor if pregnant or breastfeeding.', colorFrom: 'from-amber-400', colorTo: 'to-yellow-500' },
  { id: '4', name: 'Cetirizine 10mg', dosageForm: 'Tablets', price: 8.99, category: 'Cold & Flu', description: 'Antihistamine for allergy relief including hay fever, hives, and allergic rhinitis.', usage: 'Take 1 tablet daily. Can be taken with or without food.', warnings: 'May cause drowsiness. Avoid alcohol while taking this medicine.', colorFrom: 'from-purple-400', colorTo: 'to-violet-500' },
  { id: '5', name: 'Omeprazole 20mg', dosageForm: 'Capsules', price: 11.49, category: 'Digestive Health', description: 'Proton pump inhibitor for heartburn, acid reflux, and stomach ulcer treatment.', usage: 'Take 1 capsule daily before breakfast. Swallow whole.', warnings: 'Long-term use should be monitored by a doctor. Do not crush or chew capsules.', colorFrom: 'from-rose-400', colorTo: 'to-pink-500' },
  { id: '6', name: 'Bandage Pack', dosageForm: 'Assorted Pack', price: 4.99, category: 'First Aid', description: 'Comprehensive first aid bandage pack with adhesive bandages, gauze, and medical tape.', usage: 'Clean wound before applying. Change bandages daily or when soiled.', warnings: 'For external use only. Seek medical attention for deep or infected wounds.', colorFrom: 'from-red-400', colorTo: 'to-orange-500' },
  { id: '7', name: 'Vitamin C 1000mg', dosageForm: 'Effervescent Tablets', price: 9.99, category: 'Vitamins & Supplements', description: 'High-dose Vitamin C for immune system support and antioxidant protection.', usage: 'Dissolve 1 tablet in a glass of water daily.', warnings: 'Excessive intake may cause digestive discomfort. Store in a cool, dry place.', colorFrom: 'from-orange-400', colorTo: 'to-amber-500' },
  { id: '8', name: 'Cough Syrup', dosageForm: 'Liquid 150ml', price: 6.99, category: 'Cold & Flu', description: 'Soothing cough syrup for dry and tickly coughs with honey and lemon flavor.', usage: 'Adults: 10ml every 4 hours. Children 6-12: 5ml every 4 hours.', warnings: 'Contains sugar. Not suitable for children under 6. May cause drowsiness.', colorFrom: 'from-teal-400', colorTo: 'to-emerald-500' },
  { id: '9', name: 'Antiseptic Cream', dosageForm: 'Tube 30g', price: 5.49, category: 'Skin Care', description: 'Broad-spectrum antiseptic cream for minor cuts, grazes, and skin infections.', usage: 'Apply a thin layer to the affected area 2-3 times daily.', warnings: 'For external use only. Discontinue if irritation occurs.', colorFrom: 'from-green-400', colorTo: 'to-emerald-500' },
  { id: '10', name: 'Eye Drops', dosageForm: 'Solution 10ml', price: 8.49, category: 'Eye Care', description: 'Lubricating eye drops for dry, tired, and irritated eyes. Preservative-free formula.', usage: 'Instill 1-2 drops in each eye as needed throughout the day.', warnings: 'Do not use if solution is cloudy. Discard 28 days after opening.', colorFrom: 'from-sky-400', colorTo: 'to-blue-500' },
  { id: '11', name: 'Probiotic Capsules', dosageForm: 'Capsules', price: 15.99, category: 'Digestive Health', description: 'Multi-strain probiotic with 10 billion CFU for gut health and digestive balance.', usage: 'Take 1 capsule daily with breakfast.', warnings: 'Store in refrigerator for best results. Consult doctor if immunocompromised.', colorFrom: 'from-lime-400', colorTo: 'to-green-500' },
  { id: '12', name: 'Zinc Tablets 15mg', dosageForm: 'Tablets', price: 7.99, category: 'Immunity', description: 'Essential zinc supplement for immune function, skin health, and wound healing.', usage: 'Take 1 tablet daily with food.', warnings: 'Do not take on an empty stomach. May interact with certain antibiotics.', colorFrom: 'from-indigo-400', colorTo: 'to-purple-500' },
  { id: '13', name: 'Multivitamin Gummies', dosageForm: 'Gummies', price: 13.99, category: 'Vitamins & Supplements', description: 'Delicious fruit-flavored gummies with essential vitamins and minerals for daily health.', usage: 'Chew 2 gummies daily. Do not exceed recommended dose.', warnings: 'Contains sugars. Keep out of reach of children to prevent overconsumption.', colorFrom: 'from-pink-400', colorTo: 'to-rose-500' },
  { id: '14', name: 'Pain Relief Gel', dosageForm: 'Gel 50g', price: 9.49, category: 'Pain Relief', description: 'Topical pain relief gel with anti-inflammatory action for muscle and joint pain.', usage: 'Apply to affected area 3-4 times daily. Massage gently.', warnings: 'For external use only. Avoid contact with eyes and broken skin.', colorFrom: 'from-cyan-400', colorTo: 'to-teal-500' },
  { id: '15', name: 'Allergy Nasal Spray', dosageForm: 'Spray 15ml', price: 10.99, category: 'Cold & Flu', description: 'Fast-acting nasal spray for allergic rhinitis and hay fever symptoms.', usage: 'Spray 1-2 times into each nostril once daily.', warnings: 'Do not use for more than 3 months without consulting a doctor.', colorFrom: 'from-violet-400', colorTo: 'to-purple-500' },
  { id: '16', name: 'Electrolyte Powder', dosageForm: 'Sachets x10', price: 6.49, category: 'Immunity', description: 'Rehydration salts for replacing fluids and electrolytes lost during illness or exercise.', usage: 'Dissolve 1 sachet in 200ml of water. Drink as needed.', warnings: 'Not for infants without medical advice. Use within 1 hour of preparation.', colorFrom: 'from-yellow-400', colorTo: 'to-orange-500' },
]

const CATEGORIES = [
  { name: 'All', icon: HiOutlineSparkles },
  { name: 'Pain Relief', icon: HiOutlineLightningBolt },
  { name: 'Vitamins & Supplements', icon: BiCapsule },
  { name: 'First Aid', icon: BiFirstAid },
  { name: 'Digestive Health', icon: BiBody },
  { name: 'Skin Care', icon: BiDroplet },
  { name: 'Eye Care', icon: HiOutlineEye },
  { name: 'Cold & Flu', icon: HiOutlineShieldCheck },
  { name: 'Immunity', icon: HiOutlineSparkles },
]

const MOCK_ACTIVE_ORDERS: MockOrder[] = [
  {
    id: 'ORD-20240215-001',
    date: '2025-02-15',
    items: [{ name: 'Paracetamol 500mg', qty: 2, price: 5.99 }, { name: 'Vitamin C 1000mg', qty: 1, price: 9.99 }],
    total: 21.97,
    status: 'out_for_delivery',
    estimatedTime: '30-45 min',
    isActive: true,
  },
  {
    id: 'ORD-20240214-003',
    date: '2025-02-14',
    items: [{ name: 'Omeprazole 20mg', qty: 1, price: 11.49 }, { name: 'Probiotic Capsules', qty: 1, price: 15.99 }],
    total: 32.47,
    status: 'packed',
    estimatedTime: '1-2 hours',
    isActive: true,
  },
  {
    id: 'ORD-20240214-002',
    date: '2025-02-14',
    items: [{ name: 'Eye Drops', qty: 2, price: 8.49 }],
    total: 21.97,
    status: 'confirmed',
    estimatedTime: '2-3 hours',
    isActive: true,
  },
]

const MOCK_PAST_ORDERS: MockOrder[] = [
  {
    id: 'ORD-20240210-001',
    date: '2025-02-10',
    items: [{ name: 'Ibuprofen 400mg', qty: 1, price: 7.49 }, { name: 'Bandage Pack', qty: 2, price: 4.99 }],
    total: 22.46,
    status: 'delivered',
    isActive: false,
  },
  {
    id: 'ORD-20240205-002',
    date: '2025-02-05',
    items: [{ name: 'Vitamin D3 2000IU', qty: 1, price: 12.99 }, { name: 'Zinc Tablets 15mg', qty: 1, price: 7.99 }],
    total: 25.97,
    status: 'delivered',
    isActive: false,
  },
  {
    id: 'ORD-20240201-001',
    date: '2025-02-01',
    items: [{ name: 'Cough Syrup', qty: 1, price: 6.99 }, { name: 'Allergy Nasal Spray', qty: 1, price: 10.99 }, { name: 'Cetirizine 10mg', qty: 1, price: 8.99 }],
    total: 31.96,
    status: 'delivered',
    isActive: false,
  },
  {
    id: 'ORD-20240125-003',
    date: '2025-01-25',
    items: [{ name: 'Multivitamin Gummies', qty: 2, price: 13.99 }],
    total: 32.97,
    status: 'delivered',
    isActive: false,
  },
]

const MOCK_SUBSCRIPTIONS: Subscription[] = [
  { id: 'sub-1', medicineName: 'Vitamin D3 2000IU', frequency: 'Monthly', nextDelivery: '2025-03-15', price: 12.99, isPaused: false },
  { id: 'sub-2', medicineName: 'Omeprazole 20mg', frequency: 'Monthly', nextDelivery: '2025-03-01', price: 11.49, isPaused: false },
  { id: 'sub-3', medicineName: 'Probiotic Capsules', frequency: 'Weekly', nextDelivery: '2025-02-22', price: 15.99, isPaused: true },
]

const SAMPLE_CHAT_MESSAGES: ChatMessage[] = [
  { id: 's1', role: 'user', text: 'What is the recommended dosage for Ibuprofen?', timestamp: Date.now() - 60000 },
  { id: 's2', role: 'bot', text: 'The recommended dosage for Ibuprofen 400mg is 1 tablet every 6-8 hours, taken with food. The maximum daily dose is 3 tablets (1200mg). Always take with or after food to reduce the risk of stomach irritation.\n\nFor children aged 12 and over, the adult dose applies. For children under 12, please consult a healthcare professional for appropriate dosing.', suggestions: ['What are the side effects?', 'Can I take it with Paracetamol?', 'Track my order'], category: 'dosage', timestamp: Date.now() - 55000 },
  { id: 's3', role: 'user', text: 'Can I take it with Paracetamol?', timestamp: Date.now() - 50000 },
  { id: 's4', role: 'bot', text: 'Yes, Ibuprofen and Paracetamol can generally be taken together safely. They work in different ways to relieve pain:\n\n- **Paracetamol** works centrally to reduce pain signals\n- **Ibuprofen** reduces inflammation at the site of pain\n\nHowever, always follow the recommended dose for each medicine separately. If you have any pre-existing conditions, especially kidney or liver issues, consult your pharmacist or doctor before combining them.', suggestions: ['Dosage schedule when combined', 'Product recommendations', 'Talk to a pharmacist'], category: 'dosage', timestamp: Date.now() - 45000 },
]

// --- Helpers ---
function renderMarkdown(text: string) {
  if (!text) return null
  return (
    <div className="space-y-1.5">
      {text.split('\n').map((line, i) => {
        if (line.startsWith('### ')) return <h4 key={i} className="font-semibold text-sm mt-3 mb-1">{line.slice(4)}</h4>
        if (line.startsWith('## ')) return <h3 key={i} className="font-semibold text-base mt-3 mb-1">{line.slice(3)}</h3>
        if (line.startsWith('# ')) return <h2 key={i} className="font-bold text-lg mt-4 mb-2">{line.slice(2)}</h2>
        if (line.startsWith('- ') || line.startsWith('* ')) return <li key={i} className="ml-4 list-disc text-sm">{formatInline(line.slice(2))}</li>
        if (/^\d+\.\s/.test(line)) return <li key={i} className="ml-4 list-decimal text-sm">{formatInline(line.replace(/^\d+\.\s/, ''))}</li>
        if (!line.trim()) return <div key={i} className="h-1" />
        return <p key={i} className="text-sm leading-relaxed">{formatInline(line)}</p>
      })}
    </div>
  )
}

function formatInline(text: string) {
  const parts = text.split(/\*\*(.*?)\*\*/g)
  if (parts.length === 1) return text
  return parts.map((part, i) =>
    i % 2 === 1 ? <strong key={i} className="font-semibold">{part}</strong> : part
  )
}

function generateMsgId() {
  return 'msg-' + Math.random().toString(36).substring(2, 11)
}

// --- ErrorBoundary ---
class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean; error: string }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props)
    this.state = { hasError: false, error: '' }
  }
  static getDerivedStateFromError(error: Error) {
    return { hasError: true, error: error.message }
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-background text-foreground">
          <div className="text-center p-8 max-w-md">
            <h2 className="text-xl font-semibold mb-2">Something went wrong</h2>
            <p className="text-muted-foreground mb-4 text-sm">{this.state.error}</p>
            <button onClick={() => this.setState({ hasError: false, error: '' })} className="px-4 py-2 bg-primary text-primary-foreground rounded-md text-sm">Try again</button>
          </div>
        </div>
      )
    }
    return this.props.children
  }
}

// --- Inline Components ---

function GlassCard({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={cn('backdrop-blur-[16px] bg-white/75 border border-white/[0.18] shadow-md rounded-[0.875rem]', className)}>
      {children}
    </div>
  )
}

function ProductCard({ product, onAddToCart, onClick }: { product: Product; onAddToCart: (p: Product) => void; onClick: (p: Product) => void }) {
  const [added, setAdded] = useState(false)

  const handleAdd = (e: React.MouseEvent) => {
    e.stopPropagation()
    onAddToCart(product)
    setAdded(true)
    setTimeout(() => setAdded(false), 1500)
  }

  return (
    <GlassCard className="p-0 overflow-hidden cursor-pointer transition-all duration-300 hover:shadow-lg hover:scale-[1.02] group">
      <div onClick={() => onClick(product)}>
        <div className={cn('h-36 bg-gradient-to-br flex items-center justify-center', product.colorFrom, product.colorTo)}>
          <BiCapsule className="h-12 w-12 text-white/80 group-hover:scale-110 transition-transform duration-300" />
        </div>
        <div className="p-4 space-y-2">
          <h3 className="font-medium text-sm text-foreground leading-tight">{product.name}</h3>
          <p className="text-xs text-muted-foreground">{product.dosageForm}</p>
          <div className="flex items-center justify-between pt-1">
            <span className="text-lg font-semibold text-primary">${product.price.toFixed(2)}</span>
            <Button size="sm" className="rounded-[0.875rem] text-xs h-8 px-3" onClick={handleAdd} disabled={added}>
              {added ? <><FiCheck className="mr-1 h-3 w-3" /> Added</> : <><FiPlus className="mr-1 h-3 w-3" /> Add</>}
            </Button>
          </div>
        </div>
      </div>
    </GlassCard>
  )
}

function OrderStepper({ status }: { status: string }) {
  const steps = ['Confirmed', 'Packed', 'Out for Delivery', 'Delivered']
  const statusMap: Record<string, number> = { confirmed: 0, packed: 1, out_for_delivery: 2, delivered: 3 }
  const currentStep = statusMap[status] ?? 0

  return (
    <div className="flex items-center w-full py-3">
      {steps.map((step, idx) => (
        <React.Fragment key={step}>
          <div className="flex flex-col items-center flex-shrink-0">
            <div className={cn('w-8 h-8 rounded-full flex items-center justify-center text-xs font-medium border-2 transition-colors', idx <= currentStep ? 'bg-primary text-primary-foreground border-primary' : 'bg-muted text-muted-foreground border-border')}>
              {idx < currentStep ? <FiCheck className="h-4 w-4" /> : idx + 1}
            </div>
            <span className={cn('text-[10px] mt-1 text-center w-16', idx <= currentStep ? 'text-primary font-medium' : 'text-muted-foreground')}>{step}</span>
          </div>
          {idx < steps.length - 1 && (
            <div className={cn('flex-1 h-0.5 mx-1 rounded-full transition-colors', idx < currentStep ? 'bg-primary' : 'bg-border')} />
          )}
        </React.Fragment>
      ))}
    </div>
  )
}

function ChatWidget({
  chatOpen,
  setChatOpen,
  messages,
  setMessages,
  sessionId,
  sampleMode,
}: {
  chatOpen: boolean
  setChatOpen: (v: boolean) => void
  messages: ChatMessage[]
  setMessages: React.Dispatch<React.SetStateAction<ChatMessage[]>>
  sessionId: string
  sampleMode: boolean
}) {
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [activeAgentId, setActiveAgentId] = useState<string | null>(null)
  const scrollRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight
    }
  }, [messages, loading])

  const sendMessage = useCallback(async (text: string) => {
    if (!text.trim()) return
    const userMsg: ChatMessage = { id: generateMsgId(), role: 'user', text: text.trim(), timestamp: Date.now() }
    setMessages(prev => [...prev, userMsg])
    setInput('')
    setLoading(true)
    setActiveAgentId(AGENT_ID)

    try {
      const result = await callAIAgent(text.trim(), AGENT_ID, { session_id: sessionId })

      let responseText = ''
      let suggestions: string[] = []
      let category = ''

      if (result.success && result.response) {
        const agentResult = result?.response?.result
        if (typeof agentResult === 'object' && agentResult !== null) {
          responseText = agentResult?.response || agentResult?.text || agentResult?.message || extractText(result.response)
          suggestions = Array.isArray(agentResult?.suggestions) ? agentResult.suggestions : []
          category = agentResult?.category || ''
        } else {
          responseText = extractText(result.response)
        }
      } else {
        responseText = result?.error || 'Sorry, I could not process your request. Please try again.'
      }

      const botMsg: ChatMessage = {
        id: generateMsgId(),
        role: 'bot',
        text: responseText || 'I received your message but could not generate a response.',
        suggestions,
        category,
        timestamp: Date.now(),
      }
      setMessages(prev => [...prev, botMsg])
    } catch {
      const errorMsg: ChatMessage = {
        id: generateMsgId(),
        role: 'bot',
        text: 'An error occurred while processing your request. Please try again.',
        timestamp: Date.now(),
      }
      setMessages(prev => [...prev, errorMsg])
    } finally {
      setLoading(false)
      setActiveAgentId(null)
    }
  }, [sessionId, setMessages])

  const quickActions = ['Track Order', 'Dosage Info', 'Subscription Help', 'Product Search']

  if (!chatOpen) {
    return (
      <button onClick={() => setChatOpen(true)} className="fixed bottom-6 right-6 z-50 w-14 h-14 rounded-full bg-primary text-primary-foreground shadow-lg shadow-primary/30 flex items-center justify-center hover:scale-105 transition-transform duration-200">
        <FiMessageCircle className="h-6 w-6" />
      </button>
    )
  }

  return (
    <div className="fixed bottom-6 right-6 z-50 w-[380px] max-w-[calc(100vw-3rem)]">
      <GlassCard className="flex flex-col overflow-hidden shadow-xl border border-primary/20">
        {/* Header */}
        <div className="bg-primary text-primary-foreground px-4 py-3 flex items-center justify-between flex-shrink-0">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-full bg-white/20 flex items-center justify-center">
              <BiCapsule className="h-4 w-4" />
            </div>
            <div>
              <p className="text-sm font-semibold">MediBot</p>
              <p className="text-[10px] opacity-80">
                {activeAgentId ? 'Thinking...' : 'Online'}
              </p>
            </div>
          </div>
          <button onClick={() => setChatOpen(false)} className="text-white/80 hover:text-white">
            <FiX className="h-5 w-5" />
          </button>
        </div>

        {/* Messages */}
        <div ref={scrollRef} className="flex-1 overflow-y-auto p-4 space-y-3 max-h-[350px] min-h-[250px] bg-white/40">
          {messages.length === 0 && !sampleMode && (
            <div className="text-center py-8">
              <BiCapsule className="h-10 w-10 mx-auto text-primary/40 mb-2" />
              <p className="text-sm text-muted-foreground">Hi! I am MediBot, your medicine assistant.</p>
              <p className="text-xs text-muted-foreground mt-1">Ask me about products, dosages, orders, or subscriptions.</p>
            </div>
          )}
          {messages.map((msg) => (
            <div key={msg.id} className={cn('flex', msg.role === 'user' ? 'justify-end' : 'justify-start')}>
              <div className={cn('max-w-[85%] rounded-[0.875rem] px-3.5 py-2.5', msg.role === 'user' ? 'bg-primary text-primary-foreground' : 'bg-secondary text-secondary-foreground')}>
                {msg.role === 'bot' ? renderMarkdown(msg.text) : <p className="text-sm">{msg.text}</p>}
                {msg.category && msg.role === 'bot' && (
                  <Badge variant="outline" className="mt-2 text-[10px] bg-white/50">{msg.category}</Badge>
                )}
                {Array.isArray(msg.suggestions) && msg.suggestions.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 mt-2.5">
                    {msg.suggestions.map((s, si) => (
                      <button key={si} onClick={() => sendMessage(s)} className="text-[11px] px-2.5 py-1 rounded-full bg-primary/10 text-primary hover:bg-primary/20 transition-colors border border-primary/20">{s}</button>
                    ))}
                  </div>
                )}
              </div>
            </div>
          ))}
          {loading && (
            <div className="flex justify-start">
              <div className="bg-secondary text-secondary-foreground rounded-[0.875rem] px-4 py-3">
                <div className="flex gap-1">
                  <span className="w-2 h-2 bg-muted-foreground/40 rounded-full animate-bounce" />
                  <span className="w-2 h-2 bg-muted-foreground/40 rounded-full animate-bounce" style={{ animationDelay: '0.15s' }} />
                  <span className="w-2 h-2 bg-muted-foreground/40 rounded-full animate-bounce" style={{ animationDelay: '0.3s' }} />
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Quick Actions */}
        <div className="px-3 py-2 border-t border-border/50 bg-white/50 flex gap-1.5 overflow-x-auto flex-shrink-0">
          {quickActions.map((action) => (
            <button key={action} onClick={() => sendMessage(action)} className="text-[11px] px-2.5 py-1 rounded-full bg-primary/10 text-primary hover:bg-primary/20 transition-colors whitespace-nowrap border border-primary/20 flex-shrink-0">{action}</button>
          ))}
        </div>

        {/* Input */}
        <div className="px-3 py-2.5 border-t border-border/50 bg-white/60 flex gap-2 flex-shrink-0">
          <Input
            placeholder="Ask MediBot..."
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendMessage(input) } }}
            className="flex-1 text-sm h-9 rounded-[0.875rem] bg-white/80"
            disabled={loading}
          />
          <Button size="sm" className="h-9 w-9 p-0 rounded-[0.875rem]" onClick={() => sendMessage(input)} disabled={loading || !input.trim()}>
            <FiSend className="h-4 w-4" />
          </Button>
        </div>
      </GlassCard>
    </div>
  )
}

// --- Main Page ---
export default function Page() {
  // Navigation & screens
  const [activeScreen, setActiveScreen] = useState<ScreenType>('home')
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null)
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedCategory, setSelectedCategory] = useState('All')
  const [sampleMode, setSampleMode] = useState(false)

  // Cart
  const [cart, setCart] = useState<CartItem[]>([])

  // Chat
  const [chatOpen, setChatOpen] = useState(false)
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([])
  const [sessionId] = useState(() => 'session-' + Date.now() + '-' + Math.random().toString(36).substring(2, 8))

  // Product detail
  const [detailQty, setDetailQty] = useState(1)
  const [detailAdded, setDetailAdded] = useState(false)

  // Subscriptions
  const [subscriptions, setSubscriptions] = useState<Subscription[]>(MOCK_SUBSCRIPTIONS)
  const [newSubSearch, setNewSubSearch] = useState('')
  const [newSubFrequency, setNewSubFrequency] = useState<'Weekly' | 'Bi-Weekly' | 'Monthly'>('Monthly')

  // Orders
  const [ordersTab, setOrdersTab] = useState('active')

  // Checkout form
  const [checkoutForm, setCheckoutForm] = useState({ name: '', address: '', city: '', zip: '', phone: '' })
  const [orderPlaced, setOrderPlaced] = useState(false)

  // Active agent tracking
  const [activeAgentId, setActiveAgentId] = useState<string | null>(null)

  // Sample mode
  useEffect(() => {
    if (sampleMode) {
      setChatMessages(SAMPLE_CHAT_MESSAGES)
      if (cart.length === 0) {
        setCart([
          { product: PRODUCTS[0], quantity: 2 },
          { product: PRODUCTS[2], quantity: 1 },
          { product: PRODUCTS[6], quantity: 3 },
        ])
      }
      setCheckoutForm({ name: 'Jane Doe', address: '123 Emerald Lane', city: 'San Francisco', zip: '94102', phone: '(415) 555-0123' })
    } else {
      setChatMessages([])
    }
  }, [sampleMode])

  // Filtered products
  const filteredProducts = useMemo(() => {
    let result = PRODUCTS
    if (selectedCategory !== 'All') {
      result = result.filter(p => p.category === selectedCategory)
    }
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase()
      result = result.filter(p => p.name.toLowerCase().includes(q) || p.category.toLowerCase().includes(q) || p.dosageForm.toLowerCase().includes(q))
    }
    return result
  }, [selectedCategory, searchQuery])

  // Cart helpers
  const addToCart = useCallback((product: Product) => {
    setCart(prev => {
      const existing = prev.find(item => item.product.id === product.id)
      if (existing) {
        return prev.map(item => item.product.id === product.id ? { ...item, quantity: item.quantity + 1 } : item)
      }
      return [...prev, { product, quantity: 1 }]
    })
  }, [])

  const updateCartQty = useCallback((productId: string, delta: number) => {
    setCart(prev => {
      return prev.map(item => {
        if (item.product.id === productId) {
          const newQty = item.quantity + delta
          return newQty > 0 ? { ...item, quantity: newQty } : item
        }
        return item
      }).filter(item => item.quantity > 0)
    })
  }, [])

  const removeFromCart = useCallback((productId: string) => {
    setCart(prev => prev.filter(item => item.product.id !== productId))
  }, [])

  const cartCount = useMemo(() => cart.reduce((sum, item) => sum + item.quantity, 0), [cart])
  const cartSubtotal = useMemo(() => cart.reduce((sum, item) => sum + item.product.price * item.quantity, 0), [cart])
  const deliveryFee = cart.length > 0 ? 4.99 : 0
  const cartTotal = cartSubtotal + deliveryFee

  // Navigations
  const goToProduct = (product: Product) => {
    setSelectedProduct(product)
    setDetailQty(1)
    setDetailAdded(false)
    setActiveScreen('product')
  }

  const goBack = () => {
    setActiveScreen('home')
    setSelectedProduct(null)
  }

  const handlePlaceOrder = () => {
    setOrderPlaced(true)
    setTimeout(() => {
      setCart([])
      setOrderPlaced(false)
      setCheckoutForm({ name: '', address: '', city: '', zip: '', phone: '' })
      setActiveScreen('orders')
    }, 2000)
  }

  const handleReorder = (order: MockOrder) => {
    const newItems: CartItem[] = (order?.items ?? []).map((item) => {
      const found = PRODUCTS.find(p => p.name === item.name)
      if (found) return { product: found, quantity: item.qty }
      return null
    }).filter(Boolean) as CartItem[]
    setCart(prev => {
      const merged = [...prev]
      newItems.forEach(ni => {
        const existing = merged.find(m => m.product.id === ni.product.id)
        if (existing) {
          existing.quantity += ni.quantity
        } else {
          merged.push(ni)
        }
      })
      return merged
    })
    setActiveScreen('cart')
  }

  // Sub search products
  const subSearchResults = useMemo(() => {
    if (!newSubSearch.trim()) return []
    const q = newSubSearch.toLowerCase()
    return PRODUCTS.filter(p => p.name.toLowerCase().includes(q)).slice(0, 5)
  }, [newSubSearch])

  const addSubscription = (product: Product) => {
    const exists = subscriptions.find(s => s.medicineName === product.name)
    if (exists) return
    setSubscriptions(prev => [...prev, {
      id: 'sub-' + Date.now(),
      medicineName: product.name,
      frequency: newSubFrequency,
      nextDelivery: '2025-03-20',
      price: product.price,
      isPaused: false,
    }])
    setNewSubSearch('')
  }

  const toggleSubPause = (subId: string) => {
    setSubscriptions(prev => prev.map(s => s.id === subId ? { ...s, isPaused: !s.isPaused } : s))
  }

  const cancelSubscription = (subId: string) => {
    setSubscriptions(prev => prev.filter(s => s.id !== subId))
  }

  // Nav items
  const navItems = [
    { key: 'home' as ScreenType, label: 'Home', icon: FiHome },
    { key: 'prescriptions' as ScreenType, label: 'Prescriptions', icon: FiFileText },
    { key: 'orders' as ScreenType, label: 'Orders', icon: FiPackage },
    { key: 'subscriptions' as ScreenType, label: 'Subscriptions', icon: FiRefreshCw },
  ]

  return (
    <ErrorBoundary>
      <div className="min-h-screen bg-background text-foreground font-sans">
        {/* Top Navigation */}
        <nav className="sticky top-0 z-40 backdrop-blur-[16px] bg-white/70 border-b border-white/[0.18] shadow-sm">
          <div className="max-w-7xl mx-auto px-4 sm:px-6">
            <div className="flex items-center justify-between h-16">
              {/* Logo */}
              <button onClick={goBack} className="flex items-center gap-2 flex-shrink-0">
                <div className="w-9 h-9 rounded-[0.875rem] bg-primary flex items-center justify-center">
                  <BiCapsule className="h-5 w-5 text-primary-foreground" />
                </div>
                <span className="text-xl font-bold tracking-tight text-foreground">MediDash</span>
              </button>

              {/* Nav Links (desktop) */}
              <div className="hidden md:flex items-center gap-1">
                {navItems.map((item) => {
                  const Icon = item.icon
                  return (
                    <button key={item.key} onClick={() => { setActiveScreen(item.key); setSelectedProduct(null) }} className={cn('flex items-center gap-1.5 px-3 py-2 rounded-[0.875rem] text-sm font-medium transition-colors', activeScreen === item.key ? 'bg-primary/10 text-primary' : 'text-muted-foreground hover:text-foreground hover:bg-secondary')}>
                      <Icon className="h-4 w-4" />
                      {item.label}
                    </button>
                  )
                })}
              </div>

              {/* Search + Cart */}
              <div className="flex items-center gap-3">
                <div className="relative hidden sm:block">
                  <FiSearch className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    placeholder="Search medicines..."
                    value={searchQuery}
                    onChange={(e) => { setSearchQuery(e.target.value); if (activeScreen !== 'home') { setActiveScreen('home'); setSelectedProduct(null) } }}
                    className="pl-9 w-48 lg:w-64 h-9 rounded-[0.875rem] bg-white/80 text-sm"
                  />
                </div>
                {/* Sample Data Toggle */}
                <div className="hidden sm:flex items-center gap-2">
                  <Label htmlFor="sample-toggle" className="text-xs text-muted-foreground cursor-pointer">Sample Data</Label>
                  <Switch id="sample-toggle" checked={sampleMode} onCheckedChange={setSampleMode} />
                </div>
                <button onClick={() => setActiveScreen('cart')} className="relative p-2 rounded-[0.875rem] hover:bg-secondary transition-colors">
                  <FiShoppingCart className="h-5 w-5 text-foreground" />
                  {cartCount > 0 && (
                    <span className="absolute -top-1 -right-1 w-5 h-5 rounded-full bg-primary text-primary-foreground text-[10px] font-bold flex items-center justify-center">{cartCount}</span>
                  )}
                </button>
              </div>
            </div>

            {/* Mobile Nav */}
            <div className="flex md:hidden items-center gap-1 pb-2 overflow-x-auto">
              {navItems.map((item) => {
                const Icon = item.icon
                return (
                  <button key={item.key} onClick={() => { setActiveScreen(item.key); setSelectedProduct(null) }} className={cn('flex items-center gap-1 px-3 py-1.5 rounded-[0.875rem] text-xs font-medium transition-colors whitespace-nowrap flex-shrink-0', activeScreen === item.key ? 'bg-primary/10 text-primary' : 'text-muted-foreground hover:text-foreground')}>
                    <Icon className="h-3.5 w-3.5" />
                    {item.label}
                  </button>
                )
              })}
              <div className="flex items-center gap-1.5 ml-auto sm:hidden flex-shrink-0">
                <Label htmlFor="sample-toggle-m" className="text-[10px] text-muted-foreground">Sample</Label>
                <Switch id="sample-toggle-m" checked={sampleMode} onCheckedChange={setSampleMode} />
              </div>
            </div>

            {/* Mobile Search */}
            <div className="sm:hidden pb-2">
              <div className="relative">
                <FiSearch className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search medicines..."
                  value={searchQuery}
                  onChange={(e) => { setSearchQuery(e.target.value); if (activeScreen !== 'home') { setActiveScreen('home'); setSelectedProduct(null) } }}
                  className="pl-9 h-9 rounded-[0.875rem] bg-white/80 text-sm w-full"
                />
              </div>
            </div>
          </div>
        </nav>

        {/* Main Content */}
        <main className="max-w-7xl mx-auto px-4 sm:px-6 py-6">

          {/* ===== SCREEN: HOME ===== */}
          {activeScreen === 'home' && (
            <div className="space-y-8">
              {/* Hero */}
              <GlassCard className="p-0 overflow-hidden">
                <div className="bg-gradient-to-r from-primary/90 to-emerald-600/90 p-8 md:p-12 text-white">
                  <div className="max-w-xl">
                    <h1 className="text-2xl md:text-3xl font-bold tracking-tight mb-3">Your Health, Delivered</h1>
                    <p className="text-sm md:text-base opacity-90 leading-relaxed mb-5">Get your medicines and health essentials delivered to your doorstep in under 60 minutes. Trusted quality, competitive prices.</p>
                    <div className="flex gap-3">
                      <Button className="bg-white text-primary hover:bg-white/90 rounded-[0.875rem] font-medium" onClick={() => { setSelectedCategory('All'); setSearchQuery('') }}>
                        Browse All Products
                      </Button>
                      <Button variant="outline" className="border-white/40 text-white hover:bg-white/10 rounded-[0.875rem]" onClick={() => setActiveScreen('prescriptions')}>
                        <FiUpload className="mr-2 h-4 w-4" />
                        Upload Prescription
                      </Button>
                    </div>
                  </div>
                </div>
              </GlassCard>

              {/* Category Pills */}
              <div>
                <h2 className="text-lg font-semibold tracking-tight mb-3">Categories</h2>
                <div className="flex gap-2 overflow-x-auto pb-2">
                  {CATEGORIES.map((cat) => {
                    const Icon = cat.icon
                    return (
                      <button key={cat.name} onClick={() => setSelectedCategory(cat.name)} className={cn('flex items-center gap-1.5 px-4 py-2 rounded-full text-sm font-medium whitespace-nowrap transition-all duration-200 flex-shrink-0', selectedCategory === cat.name ? 'bg-primary text-primary-foreground shadow-md shadow-primary/20' : 'bg-white/60 backdrop-blur-sm text-muted-foreground hover:bg-white/80 border border-white/[0.18]')}>
                        <Icon className="h-4 w-4" />
                        {cat.name}
                      </button>
                    )
                  })}
                </div>
              </div>

              {/* Popular Products / Deals */}
              {selectedCategory === 'All' && !searchQuery && (
                <>
                  <div>
                    <h2 className="text-lg font-semibold tracking-tight mb-4">Today&apos;s Deals</h2>
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                      {PRODUCTS.slice(0, 4).map((product) => (
                        <ProductCard key={product.id} product={product} onAddToCart={addToCart} onClick={goToProduct} />
                      ))}
                    </div>
                  </div>
                  <Separator className="bg-border/50" />
                </>
              )}

              {/* Product Grid */}
              <div>
                <div className="flex items-center justify-between mb-4">
                  <h2 className="text-lg font-semibold tracking-tight">
                    {selectedCategory === 'All' ? 'All Products' : selectedCategory}
                    {searchQuery && <span className="text-muted-foreground font-normal text-sm ml-2">({filteredProducts.length} results)</span>}
                  </h2>
                </div>
                {filteredProducts.length === 0 ? (
                  <GlassCard className="p-12 text-center">
                    <FiSearch className="h-10 w-10 mx-auto text-muted-foreground/40 mb-3" />
                    <p className="text-muted-foreground">No products found for &quot;{searchQuery || selectedCategory}&quot;</p>
                    <Button variant="ghost" className="mt-3" onClick={() => { setSearchQuery(''); setSelectedCategory('All') }}>Clear filters</Button>
                  </GlassCard>
                ) : (
                  <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                    {filteredProducts.map((product) => (
                      <ProductCard key={product.id} product={product} onAddToCart={addToCart} onClick={goToProduct} />
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* ===== SCREEN: PRODUCT DETAIL ===== */}
          {activeScreen === 'product' && selectedProduct && (
            <div className="space-y-6">
              <button onClick={goBack} className="flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground transition-colors">
                <FiChevronLeft className="h-4 w-4" />
                Back to Products
              </button>

              <div className="grid md:grid-cols-2 gap-6">
                {/* Image */}
                <GlassCard className="p-0 overflow-hidden">
                  <div className={cn('h-64 md:h-80 bg-gradient-to-br flex items-center justify-center', selectedProduct.colorFrom, selectedProduct.colorTo)}>
                    <BiCapsule className="h-24 w-24 text-white/70" />
                  </div>
                </GlassCard>

                {/* Details */}
                <GlassCard className="p-6 space-y-5">
                  <div>
                    <Badge variant="outline" className="mb-2 text-xs">{selectedProduct.category}</Badge>
                    <h1 className="text-2xl font-bold tracking-tight">{selectedProduct.name}</h1>
                    <p className="text-sm text-muted-foreground mt-1">{selectedProduct.dosageForm}</p>
                  </div>

                  <p className="text-3xl font-bold text-primary">${selectedProduct.price.toFixed(2)}</p>

                  <div>
                    <h3 className="text-sm font-semibold mb-1">Description</h3>
                    <p className="text-sm text-muted-foreground leading-relaxed">{selectedProduct.description}</p>
                  </div>

                  <div>
                    <h3 className="text-sm font-semibold mb-1">Usage Instructions</h3>
                    <p className="text-sm text-muted-foreground leading-relaxed">{selectedProduct.usage}</p>
                  </div>

                  <div className="flex items-start gap-2 p-3 rounded-[0.875rem] bg-amber-50 border border-amber-200/50">
                    <FiAlertCircle className="h-4 w-4 text-amber-600 mt-0.5 flex-shrink-0" />
                    <div>
                      <h3 className="text-xs font-semibold text-amber-800">Warnings</h3>
                      <p className="text-xs text-amber-700 leading-relaxed">{selectedProduct.warnings}</p>
                    </div>
                  </div>

                  <Separator />

                  <div className="flex items-center gap-4">
                    <div className="flex items-center gap-2 border border-border rounded-[0.875rem] p-1">
                      <button onClick={() => setDetailQty(q => Math.max(1, q - 1))} className="w-8 h-8 rounded-lg hover:bg-secondary flex items-center justify-center transition-colors">
                        <FiMinus className="h-4 w-4" />
                      </button>
                      <span className="w-8 text-center text-sm font-medium">{detailQty}</span>
                      <button onClick={() => setDetailQty(q => q + 1)} className="w-8 h-8 rounded-lg hover:bg-secondary flex items-center justify-center transition-colors">
                        <FiPlus className="h-4 w-4" />
                      </button>
                    </div>
                    <Button className="flex-1 rounded-[0.875rem] h-10" onClick={() => {
                      for (let i = 0; i < detailQty; i++) addToCart(selectedProduct)
                      setDetailAdded(true)
                      setTimeout(() => setDetailAdded(false), 2000)
                    }} disabled={detailAdded}>
                      {detailAdded ? <><FiCheck className="mr-2 h-4 w-4" /> Added to Cart</> : <><FiShoppingCart className="mr-2 h-4 w-4" /> Add to Cart</>}
                    </Button>
                  </div>
                </GlassCard>
              </div>

              {/* Related Products */}
              <div>
                <h2 className="text-lg font-semibold tracking-tight mb-4">Related Products</h2>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  {PRODUCTS.filter(p => p.category === selectedProduct.category && p.id !== selectedProduct.id).slice(0, 4).map((product) => (
                    <ProductCard key={product.id} product={product} onAddToCart={addToCart} onClick={goToProduct} />
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* ===== SCREEN: PRESCRIPTIONS ===== */}
          {activeScreen === 'prescriptions' && (
            <div className="space-y-6 max-w-3xl mx-auto">
              <div>
                <h1 className="text-2xl font-bold tracking-tight">Prescription Upload</h1>
                <p className="text-sm text-muted-foreground mt-1">Upload your prescriptions securely. We accept PDF, DOCX, and TXT files.</p>
              </div>

              <GlassCard className="p-6 space-y-4">
                <div className="flex items-start gap-3 p-4 rounded-[0.875rem] bg-primary/5 border border-primary/10">
                  <FiInfo className="h-5 w-5 text-primary mt-0.5 flex-shrink-0" />
                  <div className="text-sm text-foreground space-y-1">
                    <p className="font-medium">Prescription Requirements</p>
                    <ul className="text-xs text-muted-foreground space-y-0.5 list-disc ml-4">
                      <li>Must be issued by a licensed healthcare provider</li>
                      <li>Should be dated within the last 12 months</li>
                      <li>Must include patient name, medicine name, and dosage</li>
                      <li>Accepted formats: PDF, DOCX, TXT</li>
                    </ul>
                  </div>
                </div>

                <KnowledgeBaseUpload ragId={RAG_ID} className="" onUploadSuccess={() => {}} onDeleteSuccess={() => {}} />
              </GlassCard>
            </div>
          )}

          {/* ===== SCREEN: CART & CHECKOUT ===== */}
          {activeScreen === 'cart' && (
            <div className="space-y-6">
              <h1 className="text-2xl font-bold tracking-tight">Your Cart</h1>

              {orderPlaced ? (
                <GlassCard className="p-12 text-center">
                  <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center mx-auto mb-4">
                    <FiCheck className="h-8 w-8 text-primary" />
                  </div>
                  <h2 className="text-xl font-semibold mb-2">Order Placed Successfully!</h2>
                  <p className="text-sm text-muted-foreground">Your order is being processed. Redirecting to orders...</p>
                </GlassCard>
              ) : cart.length === 0 ? (
                <GlassCard className="p-12 text-center">
                  <FiShoppingCart className="h-12 w-12 mx-auto text-muted-foreground/30 mb-4" />
                  <h2 className="text-lg font-semibold mb-2">Your cart is empty</h2>
                  <p className="text-sm text-muted-foreground mb-4">Browse our products to find what you need.</p>
                  <Button className="rounded-[0.875rem]" onClick={goBack}>Browse Products</Button>
                </GlassCard>
              ) : (
                <div className="grid lg:grid-cols-3 gap-6">
                  {/* Cart Items */}
                  <div className="lg:col-span-2 space-y-3">
                    {cart.map((item) => (
                      <GlassCard key={item.product.id} className="p-4">
                        <div className="flex items-center gap-4">
                          <div className={cn('w-16 h-16 rounded-[0.875rem] bg-gradient-to-br flex items-center justify-center flex-shrink-0', item.product.colorFrom, item.product.colorTo)}>
                            <BiCapsule className="h-7 w-7 text-white/80" />
                          </div>
                          <div className="flex-1 min-w-0">
                            <h3 className="font-medium text-sm truncate">{item.product.name}</h3>
                            <p className="text-xs text-muted-foreground">{item.product.dosageForm}</p>
                            <p className="text-sm font-semibold text-primary mt-1">${(item.product.price * item.quantity).toFixed(2)}</p>
                          </div>
                          <div className="flex items-center gap-2">
                            <div className="flex items-center gap-1 border border-border rounded-lg p-0.5">
                              <button onClick={() => updateCartQty(item.product.id, -1)} className="w-7 h-7 rounded-md hover:bg-secondary flex items-center justify-center text-muted-foreground">
                                <FiMinus className="h-3 w-3" />
                              </button>
                              <span className="w-6 text-center text-sm font-medium">{item.quantity}</span>
                              <button onClick={() => updateCartQty(item.product.id, 1)} className="w-7 h-7 rounded-md hover:bg-secondary flex items-center justify-center text-muted-foreground">
                                <FiPlus className="h-3 w-3" />
                              </button>
                            </div>
                            <button onClick={() => removeFromCart(item.product.id)} className="p-1.5 text-muted-foreground hover:text-destructive transition-colors">
                              <FiTrash2 className="h-4 w-4" />
                            </button>
                          </div>
                        </div>
                      </GlassCard>
                    ))}
                  </div>

                  {/* Order Summary + Checkout */}
                  <div className="space-y-4">
                    <GlassCard className="p-5 space-y-4">
                      <h3 className="font-semibold text-base">Order Summary</h3>
                      <div className="space-y-2 text-sm">
                        <div className="flex justify-between"><span className="text-muted-foreground">Subtotal ({cartCount} items)</span><span>${cartSubtotal.toFixed(2)}</span></div>
                        <div className="flex justify-between"><span className="text-muted-foreground">Delivery Fee</span><span>${deliveryFee.toFixed(2)}</span></div>
                        <Separator />
                        <div className="flex justify-between font-semibold text-base"><span>Total</span><span className="text-primary">${cartTotal.toFixed(2)}</span></div>
                      </div>
                    </GlassCard>

                    <GlassCard className="p-5 space-y-4">
                      <h3 className="font-semibold text-base">Delivery Address</h3>
                      <div className="space-y-3">
                        <div>
                          <Label htmlFor="name" className="text-xs text-muted-foreground mb-1 block"><FiUser className="inline h-3 w-3 mr-1" />Full Name</Label>
                          <Input id="name" placeholder="Jane Doe" value={checkoutForm.name} onChange={(e) => setCheckoutForm(prev => ({ ...prev, name: e.target.value }))} className="h-9 rounded-[0.875rem] text-sm" />
                        </div>
                        <div>
                          <Label htmlFor="address" className="text-xs text-muted-foreground mb-1 block"><FiMapPin className="inline h-3 w-3 mr-1" />Address</Label>
                          <Input id="address" placeholder="123 Main Street" value={checkoutForm.address} onChange={(e) => setCheckoutForm(prev => ({ ...prev, address: e.target.value }))} className="h-9 rounded-[0.875rem] text-sm" />
                        </div>
                        <div className="grid grid-cols-2 gap-3">
                          <div>
                            <Label htmlFor="city" className="text-xs text-muted-foreground mb-1 block">City</Label>
                            <Input id="city" placeholder="San Francisco" value={checkoutForm.city} onChange={(e) => setCheckoutForm(prev => ({ ...prev, city: e.target.value }))} className="h-9 rounded-[0.875rem] text-sm" />
                          </div>
                          <div>
                            <Label htmlFor="zip" className="text-xs text-muted-foreground mb-1 block">ZIP Code</Label>
                            <Input id="zip" placeholder="94102" value={checkoutForm.zip} onChange={(e) => setCheckoutForm(prev => ({ ...prev, zip: e.target.value }))} className="h-9 rounded-[0.875rem] text-sm" />
                          </div>
                        </div>
                        <div>
                          <Label htmlFor="phone" className="text-xs text-muted-foreground mb-1 block"><FiPhone className="inline h-3 w-3 mr-1" />Phone Number</Label>
                          <Input id="phone" type="tel" placeholder="(555) 000-0000" value={checkoutForm.phone} onChange={(e) => setCheckoutForm(prev => ({ ...prev, phone: e.target.value }))} className="h-9 rounded-[0.875rem] text-sm" />
                        </div>
                      </div>
                      <Button className="w-full rounded-[0.875rem] h-10 mt-2" onClick={handlePlaceOrder} disabled={!checkoutForm.name || !checkoutForm.address || !checkoutForm.city || !checkoutForm.zip || !checkoutForm.phone}>
                        <FiTruck className="mr-2 h-4 w-4" />
                        Place Order - ${cartTotal.toFixed(2)}
                      </Button>
                    </GlassCard>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* ===== SCREEN: ORDERS ===== */}
          {activeScreen === 'orders' && (
            <div className="space-y-6 max-w-4xl mx-auto">
              <h1 className="text-2xl font-bold tracking-tight">Orders</h1>

              <Tabs value={ordersTab} onValueChange={setOrdersTab}>
                <TabsList className="bg-white/60 backdrop-blur-sm rounded-[0.875rem]">
                  <TabsTrigger value="active" className="rounded-lg text-sm">Active Orders</TabsTrigger>
                  <TabsTrigger value="past" className="rounded-lg text-sm">Past Orders</TabsTrigger>
                </TabsList>

                <TabsContent value="active" className="mt-4 space-y-4">
                  {MOCK_ACTIVE_ORDERS.length === 0 ? (
                    <GlassCard className="p-12 text-center">
                      <FiPackage className="h-10 w-10 mx-auto text-muted-foreground/30 mb-3" />
                      <p className="text-muted-foreground">No active orders</p>
                    </GlassCard>
                  ) : (
                    MOCK_ACTIVE_ORDERS.map((order) => (
                      <GlassCard key={order.id} className="p-5 space-y-4">
                        <div className="flex items-center justify-between">
                          <div>
                            <p className="font-semibold text-sm">{order.id}</p>
                            <p className="text-xs text-muted-foreground">{order.date}</p>
                          </div>
                          <div className="text-right">
                            <p className="font-semibold text-primary">${order.total.toFixed(2)}</p>
                            {order.estimatedTime && (
                              <div className="flex items-center gap-1 text-xs text-muted-foreground">
                                <FiClock className="h-3 w-3" />
                                ETA: {order.estimatedTime}
                              </div>
                            )}
                          </div>
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          {Array.isArray(order.items) && order.items.map((item, idx) => (
                            <Badge key={idx} variant="secondary" className="text-xs">{item.name} x{item.qty}</Badge>
                          ))}
                        </div>
                        <OrderStepper status={order.status} />
                      </GlassCard>
                    ))
                  )}
                </TabsContent>

                <TabsContent value="past" className="mt-4 space-y-3">
                  {MOCK_PAST_ORDERS.length === 0 ? (
                    <GlassCard className="p-12 text-center">
                      <FiPackage className="h-10 w-10 mx-auto text-muted-foreground/30 mb-3" />
                      <p className="text-muted-foreground">No past orders yet</p>
                    </GlassCard>
                  ) : (
                    MOCK_PAST_ORDERS.map((order) => (
                      <GlassCard key={order.id} className="p-4">
                        <div className="flex items-center justify-between">
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2 mb-1">
                              <p className="font-medium text-sm">{order.id}</p>
                              <Badge variant="outline" className="text-[10px] bg-emerald-50 text-emerald-700 border-emerald-200">
                                <FiCheck className="mr-1 h-2.5 w-2.5" />
                                Delivered
                              </Badge>
                            </div>
                            <p className="text-xs text-muted-foreground mb-1.5">{order.date}</p>
                            <div className="flex flex-wrap gap-1">
                              {Array.isArray(order.items) && order.items.map((item, idx) => (
                                <span key={idx} className="text-xs text-muted-foreground">{item.name}{idx < order.items.length - 1 ? ', ' : ''}</span>
                              ))}
                            </div>
                          </div>
                          <div className="flex items-center gap-3 flex-shrink-0 ml-4">
                            <p className="font-semibold text-sm">${order.total.toFixed(2)}</p>
                            <Button size="sm" variant="outline" className="text-xs rounded-[0.875rem] h-8" onClick={() => handleReorder(order)}>
                              <FiRefreshCw className="mr-1 h-3 w-3" />
                              Reorder
                            </Button>
                          </div>
                        </div>
                      </GlassCard>
                    ))
                  )}
                </TabsContent>
              </Tabs>
            </div>
          )}

          {/* ===== SCREEN: SUBSCRIPTIONS ===== */}
          {activeScreen === 'subscriptions' && (
            <div className="space-y-6 max-w-4xl mx-auto">
              <h1 className="text-2xl font-bold tracking-tight">Subscriptions</h1>

              {/* Active Subscriptions */}
              <div className="space-y-3">
                <h2 className="text-base font-semibold">Active Subscriptions</h2>
                {subscriptions.length === 0 ? (
                  <GlassCard className="p-12 text-center">
                    <FiRefreshCw className="h-10 w-10 mx-auto text-muted-foreground/30 mb-3" />
                    <p className="text-muted-foreground mb-1">No active subscriptions</p>
                    <p className="text-xs text-muted-foreground">Set up automatic refills for your regular medicines below.</p>
                  </GlassCard>
                ) : (
                  subscriptions.map((sub) => (
                    <GlassCard key={sub.id} className={cn('p-5 transition-opacity', sub.isPaused ? 'opacity-70' : '')}>
                      <div className="flex items-center justify-between">
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-1">
                            <h3 className="font-medium text-sm">{sub.medicineName}</h3>
                            <Badge className={cn('text-[10px]', sub.isPaused ? 'bg-amber-100 text-amber-700 border-amber-200' : 'bg-emerald-100 text-emerald-700 border-emerald-200')} variant="outline">
                              {sub.isPaused ? 'Paused' : sub.frequency}
                            </Badge>
                          </div>
                          <div className="flex items-center gap-4 text-xs text-muted-foreground mt-1.5">
                            <span className="flex items-center gap-1"><FiClock className="h-3 w-3" /> Next: {sub.nextDelivery}</span>
                            <span className="font-medium text-foreground">${sub.price.toFixed(2)} / {sub.frequency === 'Weekly' ? 'week' : sub.frequency === 'Bi-Weekly' ? '2 weeks' : 'month'}</span>
                          </div>
                        </div>
                        <div className="flex items-center gap-2 flex-shrink-0 ml-4">
                          <Button size="sm" variant="outline" className="text-xs rounded-[0.875rem] h-8" onClick={() => toggleSubPause(sub.id)}>
                            {sub.isPaused ? 'Resume' : 'Pause'}
                          </Button>
                          <Button size="sm" variant="outline" className="text-xs rounded-[0.875rem] h-8 text-destructive hover:text-destructive border-destructive/30 hover:bg-destructive/5" onClick={() => cancelSubscription(sub.id)}>
                            Cancel
                          </Button>
                        </div>
                      </div>
                    </GlassCard>
                  ))
                )}
              </div>

              <Separator />

              {/* Add Subscription */}
              <GlassCard className="p-6 space-y-4">
                <h2 className="text-base font-semibold">Add New Subscription</h2>
                <p className="text-sm text-muted-foreground">Search for a medicine to set up automatic deliveries.</p>

                <div className="flex gap-3">
                  <div className="relative flex-1">
                    <FiSearch className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input
                      placeholder="Search medicines..."
                      value={newSubSearch}
                      onChange={(e) => setNewSubSearch(e.target.value)}
                      className="pl-9 h-9 rounded-[0.875rem] text-sm"
                    />
                  </div>
                  <select
                    value={newSubFrequency}
                    onChange={(e) => setNewSubFrequency(e.target.value as 'Weekly' | 'Bi-Weekly' | 'Monthly')}
                    className="h-9 rounded-[0.875rem] border border-input bg-background px-3 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
                  >
                    <option value="Weekly">Weekly</option>
                    <option value="Bi-Weekly">Bi-Weekly</option>
                    <option value="Monthly">Monthly</option>
                  </select>
                </div>

                {subSearchResults.length > 0 && (
                  <div className="border border-border rounded-[0.875rem] divide-y divide-border overflow-hidden">
                    {subSearchResults.map((product) => {
                      const alreadySubscribed = subscriptions.some(s => s.medicineName === product.name)
                      return (
                        <div key={product.id} className="flex items-center justify-between p-3 hover:bg-secondary/50 transition-colors">
                          <div className="flex items-center gap-3">
                            <div className={cn('w-10 h-10 rounded-lg bg-gradient-to-br flex items-center justify-center', product.colorFrom, product.colorTo)}>
                              <BiCapsule className="h-5 w-5 text-white/80" />
                            </div>
                            <div>
                              <p className="text-sm font-medium">{product.name}</p>
                              <p className="text-xs text-muted-foreground">${product.price.toFixed(2)} / {newSubFrequency === 'Weekly' ? 'week' : newSubFrequency === 'Bi-Weekly' ? '2 weeks' : 'month'}</p>
                            </div>
                          </div>
                          <Button size="sm" className="rounded-[0.875rem] h-8 text-xs" onClick={() => addSubscription(product)} disabled={alreadySubscribed}>
                            {alreadySubscribed ? 'Subscribed' : 'Subscribe'}
                          </Button>
                        </div>
                      )
                    })}
                  </div>
                )}
              </GlassCard>
            </div>
          )}
        </main>

        {/* Agent Info Footer */}
        <footer className="max-w-7xl mx-auto px-4 sm:px-6 pb-24">
          <GlassCard className="p-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0">
                  <BiCapsule className="h-4 w-4 text-primary" />
                </div>
                <div>
                  <p className="text-xs font-medium">MediBot Assistant Agent</p>
                  <p className="text-[10px] text-muted-foreground">AI-powered medicine assistant with knowledge base</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <div className={cn('w-2 h-2 rounded-full', activeAgentId ? 'bg-amber-400 animate-pulse' : 'bg-emerald-400')} />
                <span className="text-[10px] text-muted-foreground">{activeAgentId ? 'Processing' : 'Ready'}</span>
              </div>
            </div>
          </GlassCard>
        </footer>

        {/* Chat Widget */}
        <ChatWidget
          chatOpen={chatOpen}
          setChatOpen={setChatOpen}
          messages={chatMessages}
          setMessages={setChatMessages}
          sessionId={sessionId}
          sampleMode={sampleMode}
        />
      </div>
    </ErrorBoundary>
  )
}
