import { useState } from 'react'
import { ArrowUpRight, Coins } from 'lucide-react'

/** 1 USD funded by the overseas sponsor → 1 HealthToken (demo rate). */
const USD_TO_TOKEN = 1

function Wallet({ balance, onTopup }) {
  const [showPicker, setShowPicker] = useState(false)
  const [amount, setAmount] = useState(50)
  const tokens = Math.round(balance * USD_TO_TOKEN)

  const confirm = () => {
    onTopup(amount)
    setShowPicker(false)
  }

  return (
    <div className="max-w-sm space-y-3">
      <p className="text-sm text-gray-500">
        Sponsors fund care in USD. NovaCare converts it to HealthTokens for pharmacy delivery —
        no cash handoffs.
      </p>

      <div className="p-5 rounded-2xl bg-teal-900 text-white">
        <p className="text-xs text-teal-200 flex items-center gap-1">
          <Coins size={12} /> HealthTokens
        </p>
        <p className="text-3xl font-bold mt-1">{tokens.toLocaleString()}</p>
        <p className="text-xs text-teal-200 mt-2">Funded · ${balance.toFixed(2)} USD</p>
      </div>

      {!showPicker ? (
        <button
          type="button"
          onClick={() => setShowPicker(true)}
          className="w-full flex items-center justify-center gap-2 py-3 rounded-full bg-blue-500 text-white font-semibold text-sm"
        >
          <ArrowUpRight size={16} />
          Fund with USD
        </button>
      ) : (
        <div className="p-4 rounded-2xl border border-gray-200">
          <p className="text-sm font-semibold text-gray-900 mb-3">Sponsor top-up</p>
          <div className="grid grid-cols-4 gap-2 mb-4">
            {[25, 50, 100, 200].map((v) => (
              <button
                key={v}
                type="button"
                onClick={() => setAmount(v)}
                className={`py-2 rounded-full text-xs font-semibold ${
                  amount === v ? 'bg-blue-500 text-white' : 'bg-blue-50 text-blue-600'
                }`}
              >
                ${v}
              </button>
            ))}
          </div>
          <p className="text-xs text-gray-500 mb-3">
            ${amount} → {Math.round(amount * USD_TO_TOKEN)} HealthTokens for El Salvador /
            Guatemala pharmacy fulfillment.
          </p>
          <button
            type="button"
            onClick={confirm}
            className="w-full py-3 rounded-full bg-blue-500 text-white font-semibold text-sm"
          >
            Confirm ${amount}
          </button>
        </div>
      )}
    </div>
  )
}

export default Wallet
