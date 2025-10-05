import React, { useState } from 'react';
import { DisposalInstruction, WasteCategory, ClassificationResult } from '../types';

interface DisposalInstructionsProps {
  result: ClassificationResult;
  onBack: () => void;
  onNewScan: () => void;
}

export const DisposalInstructions: React.FC<DisposalInstructionsProps> = ({
  result,
  onBack,
  onNewScan
}) => {
  const [activeStep, setActiveStep] = useState(0);
  const instruction = getDisposalInstruction(result.category);

  return (
    <div className="w-full h-full bg-gray-50 flex flex-col">
      {/* Compact Header */}
      <div className={`${getCategoryColor(result.category)} text-white p-3`}>
        <div className="flex items-center justify-between mb-3">
          <button
            onClick={onBack}
            className="flex items-center gap-2 text-white hover:text-gray-200 transition-all duration-200 bg-white/20 backdrop-blur-sm rounded-xl px-3 py-1.5 hover:bg-white/30"
            aria-label="Go back"
          >
            <span className="text-sm">←</span>
            <span className="font-medium text-sm">Back</span>
          </button>
          <h2 className="text-lg font-bold">Disposal Guide</h2>
          <button
            onClick={onNewScan}
            className="w-8 h-8 rounded-xl bg-white/20 backdrop-blur-sm hover:bg-white/30 flex items-center justify-center text-white transition-all duration-200 hover:scale-105"
            aria-label="New scan"
          >
            ✕
          </button>
        </div>

        <div className="text-center">
          <div className="relative mb-2">
            <div className="text-3xl mb-1">{getCategoryIcon(result.category)}</div>
          </div>
          <h3 className="text-lg font-bold mb-1">{instruction.title}</h3>
          <p className="text-sm opacity-90 bg-white/20 backdrop-blur-sm rounded-full px-3 py-1 inline-block">
            Follow these steps for safe disposal
          </p>
        </div>
      </div>


      {/* Dynamic Disposal Method Guide */}
      <div className="p-2">
        <div className="bg-gradient-to-br from-emerald-50 to-green-50 border-l-4 border-emerald-400 p-4 rounded-r-xl shadow-md">
          <h4 className="font-bold text-emerald-800 mb-2 flex items-center gap-2 text-base">
            <span className="text-lg">🎯</span>
            Step {activeStep + 1} Method
          </h4>
          <div className="bg-white/70 backdrop-blur-sm rounded-lg p-3">
            <p className="text-emerald-700 font-medium leading-relaxed text-sm">
              {getStepSpecificDisposalMethod(result.category, activeStep)}
            </p>
          </div>
        </div>
      </div>

      {/* Step-by-step instructions */}
      <div className="flex-1 overflow-y-auto">
        <div className="p-2">
          <div className="bg-white rounded-xl shadow-md border border-gray-200 overflow-hidden">
            <div className="bg-gradient-to-r from-purple-500 to-violet-500 text-white p-3">
              <h4 className="font-bold text-base flex items-center gap-2">
                <span className="text-lg">📋</span>
                Step-by-Step Instructions
              </h4>
              <p className="text-purple-100 text-xs mt-1">Tap any step to select it - {instruction.steps.length} steps total</p>
            </div>

            <div className="p-3">
              <div className="space-y-3">
                {instruction.steps.map((step, index) => (
                  <StepCard
                    key={index}
                    step={step}
                    stepNumber={index + 1}
                    isActive={index === activeStep}
                    isCompleted={index < activeStep}
                    onClick={() => setActiveStep(index)}
                  />
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Enhanced Tips section */}
        {instruction.tips && instruction.tips.length > 0 && (
          <div className="bg-gradient-to-br from-purple-50 to-violet-50 border-t border-purple-200 p-3 mx-2 mb-2 rounded-xl shadow-md">
            <h4 className="text-purple-800 font-bold mb-3 flex items-center gap-2 text-base">
              <span className="text-lg">💡</span>
              Helpful Tips
            </h4>
            <ul className="text-purple-700 text-xs space-y-2">
              {instruction.tips.map((tip, index) => (
                <li key={index} className="flex items-start bg-white/60 backdrop-blur-sm rounded-lg p-2">
                  <span className="text-purple-500 mr-2 font-bold">•</span>
                  <span className="leading-relaxed">{tip}</span>
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* Enhanced Additional resources */}
        <div className="bg-gradient-to-br from-slate-50 to-gray-50 border-t border-gray-200 p-3 mx-2 rounded-t-xl shadow-md">
          <h4 className="font-bold mb-3 text-slate-800 flex items-center gap-2 text-base">
            <span className="text-lg">🔗</span>
            Additional Resources
          </h4>
          <div className="space-y-2">
            <ResourceLink
              title="Find Local Disposal Centers"
              description="Locate nearby waste disposal facilities"
              icon="📍"
              action={() => window.open('https://search.earth911.com/', '_blank')}
            />
            <ResourceLink
              title="Recycling Guidelines"
              description="Learn more about recycling in your area"
              icon="♻️"
              action={() => window.open('https://www.epa.gov/recycle', '_blank')}
            />
            {result.category === 'toxic' && (
              <ResourceLink
                title="Hazardous Waste Info"
                description="EPA guidelines for hazardous waste"
                icon="☢️"
                action={() => window.open('https://www.epa.gov/hw', '_blank')}
              />
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

// Enhanced Step card component
const StepCard: React.FC<{
  step: string;
  stepNumber: number;
  isActive: boolean;
  isCompleted: boolean;
  onClick: () => void;
}> = ({ step, stepNumber, isActive, isCompleted, onClick }) => {
  return (
    <div
      onClick={onClick}
      className={`relative p-4 rounded-xl border cursor-pointer transition-all duration-300 hover:scale-[1.01] ${
        isActive
          ? 'border-purple-400 bg-gradient-to-r from-purple-50 to-violet-50 shadow-lg shadow-purple-200/50'
          : isCompleted
          ? 'border-green-400 bg-gradient-to-r from-green-50 to-emerald-50 shadow-lg shadow-green-200/50'
          : 'border-gray-200 bg-gray-50 hover:border-gray-300 hover:bg-white hover:shadow-md'
      }`}
    >
      <div className="flex items-start gap-3">
        <div
          className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold shadow-md transition-all duration-300 flex-shrink-0 ${
            isCompleted
              ? 'bg-gradient-to-br from-green-500 to-emerald-500 text-white'
              : isActive
              ? 'bg-gradient-to-br from-purple-500 to-violet-500 text-white'
              : 'bg-gradient-to-br from-gray-300 to-gray-400 text-gray-600'
          }`}
        >
          {isCompleted ? '✓' : stepNumber}
        </div>
        <div className="flex-1 min-w-0">
          <p className={`text-sm leading-relaxed font-medium break-words ${
            isActive ? 'text-purple-800' : isCompleted ? 'text-green-800' : 'text-gray-700'
          }`}>
            {step}
          </p>
          {isActive && (
            <div className="mt-2 text-xs text-purple-600 font-medium">
              👆 Current step - tap to mark complete
            </div>
          )}
        </div>
        {isCompleted && (
          <div className="text-green-500 text-lg flex-shrink-0">
            ✓
          </div>
        )}
      </div>

      {/* Progress indicator */}
      {isActive && (
        <div className="absolute bottom-0 left-0 right-0 h-1 bg-gradient-to-r from-purple-500 to-violet-500 rounded-b-xl animate-pulse"></div>
      )}
    </div>
  );
};

// Resource link component
const ResourceLink: React.FC<{
  title: string;
  description: string;
  icon: string;
  action: () => void;
}> = ({ title, description, icon, action }) => {
  return (
    <button
      onClick={action}
      className="w-full p-3 bg-white rounded-xl border border-gray-200 hover:border-gray-300 hover:shadow-md transition-all duration-300 text-left hover:scale-[1.01] shadow-sm"
    >
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-purple-100 to-violet-100 flex items-center justify-center">
          <span className="text-lg">{icon}</span>
        </div>
        <div className="flex-1">
          <div className="font-bold text-sm text-slate-800">{title}</div>
          <div className="text-xs text-slate-600">{description}</div>
        </div>
        <span className="text-gray-400 text-lg">→</span>
      </div>
    </button>
  );
};

// Helper functions
function getStepSpecificDisposalMethod(category: WasteCategory, stepIndex: number): string {
  if (category === 'toxic') {
    const toxicDisposalMethods = [
      '🏠 Step 1 - At Home: Keep toxic waste in original container, away from children/pets. Store in cool, dry place. Never mix with other chemicals. Label clearly if container is damaged.',
      '🚗 Step 2 - Prepare for Transport: Place container in sturdy box with absorbent material. Secure lid tightly. Put in car trunk, not passenger area. Drive carefully to avoid spills.',
      '📍 Step 3 - Find Disposal Site: Call 1-800-CLEANUP or visit earth911.com. Look for household hazardous waste collection days, fire stations, or certified disposal centers near you.',
      '🏢 Step 4 - At Disposal Center: Present ID and declare what you\'re disposing. Follow staff instructions. They may ask about quantity and condition. Stay with your vehicle during unloading.',
      '♻️ Step 5 - Alternative Options: Check retailer take-back programs (Home Depot for paint, Best Buy for electronics). Some auto shops take motor oil and batteries.',
      '✅ Step 6 - Completion: Get receipt if provided. Toxic waste will be neutralized, incinerated safely, or processed by certified facilities. You\'ve protected the environment!'
    ];
    return toxicDisposalMethods[stepIndex] || toxicDisposalMethods[0];
  } else if (category === 'eco') {
    const ecoDisposalMethods = [
      '🧽 Step 1 - Clean the Item: Rinse out containers to remove food/liquid residue. Remove labels if required by your area. Empty completely but don\'t need to scrub spotless.',
      '🔍 Step 2 - Check Material Type: Look for recycling codes (numbers 1-7 in triangle). Separate plastic, glass, metal, paper. Check if your area accepts that specific material type.',
      '📋 Step 3 - Follow Local Rules: Visit your city\'s recycling website or call waste management. Rules vary - some take all plastics, others only #1-2. Know your local guidelines.',
      '🗂️ Step 4 - Sort Properly: Put in correct bin - mixed recycling or separate by material. Remove caps/lids if required. Never bag recyclables unless specifically told to.',
      '📅 Step 5 - Set Out for Collection: Place bins curbside on designated recycling day. Make sure items are loose in bin, not bagged. Check collection schedule for your address.',
      '🌍 Step 6 - Recycling Process: Your items go to sorting facility, then to manufacturers who make new products. You\'ve saved energy and raw materials - great job!'
    ];
    return ecoDisposalMethods[stepIndex] || ecoDisposalMethods[0];
  } else {
    const unknownDisposalMethods = [
      '🔍 Step 1 - Identify the Item: Look for brand name, model number, material labels. Take a photo to research later. Check if it\'s electronic, chemical, or special material.',
      '💻 Step 2 - Research Online: Search "[item name] disposal" or check manufacturer website. Many companies provide disposal instructions for their products.',
      '📞 Step 3 - Call Local Authority: Contact your city\'s waste management department. They have lists of accepted items and special collection programs.',
      '🏪 Step 4 - Check Retailer Programs: Many stores take back items they sell - electronics at Best Buy, batteries at auto stores, paint at home improvement stores.',
      '♻️ Step 5 - Reuse/Donate First: Check if item still works. Post on Facebook Marketplace, donate to charity, or give to someone who needs it.',
      '🗑️ Step 6 - Final Disposal: If all else fails, follow local guidelines. When in doubt, treat as hazardous and take to special collection event rather than regular trash.'
    ];
    return unknownDisposalMethods[stepIndex] || unknownDisposalMethods[0];
  }
}

function getDisposalInstruction(category: WasteCategory): DisposalInstruction {
  switch (category) {
    case 'toxic':
      return {
        category: 'toxic',
        title: 'Hazardous Waste Disposal',
        steps: [
          'Do NOT put this item in regular trash or recycling bins.',
          'Check if the item is leaking or damaged. If so, handle with extra care and avoid direct contact.',
          'Place the item in a secure container or its original packaging if available.',
          'Locate your nearest hazardous waste collection center or special collection event.',
          'Transport the item safely to the disposal facility during their operating hours.',
          'Follow any specific instructions provided by the disposal facility staff.'
        ],
        tips: [
          'Many retailers offer take-back programs for electronics and batteries',
          'Some communities have monthly hazardous waste collection events',
          'Check with your local government for specific disposal guidelines',
          'Consider if the item can be reused or donated instead of disposed'
        ]
      };

    case 'eco':
      return {
        category: 'eco',
        title: 'Recycling Instructions',
        steps: [
          'Clean the item by removing any food residue, labels, or contaminants.',
          'Check your local recycling guidelines to confirm this material is accepted.',
          'Sort the item into the appropriate recycling bin based on material type.',
          'If unsure about material type, look for recycling symbols or codes on the item.',
          'Place the item loose in the recycling bin - do not bag recyclables unless specified.',
          'Ensure the item is properly prepared according to local requirements.'
        ],
        tips: [
          'Rinse containers but don\'t worry about making them spotless',
          'Remove caps and lids if required by your local program',
          'Break down cardboard boxes to save space',
          'Check if your community accepts the specific type of plastic',
          'Consider reusing items before recycling them'
        ]
      };

    default:
      return {
        category: 'unknown',
        title: 'General Disposal Guidelines',
        steps: [
          'Research the specific material or product type online or contact your local waste management.',
          'Check if the manufacturer provides disposal instructions or take-back programs.',
          'Consider if the item can be donated, sold, or given away if it\'s still functional.',
          'If disposal is necessary, contact your local waste management for guidance.',
          'When in doubt, treat the item as potentially hazardous and avoid regular trash.',
          'Document any disposal method for future reference.'
        ],
        tips: [
          'Many manufacturers have information on their websites about proper disposal',
          'Local government websites often have waste disposal guides',
          'Consider extending the item\'s life through repair or repurposing',
          'Ask your waste management company about special collection services'
        ]
      };
  }
}

function getCategoryColor(category: WasteCategory): string {
  switch (category) {
    case 'toxic':
      return 'bg-gradient-to-br from-red-500 to-pink-500';
    case 'eco':
      return 'bg-gradient-to-br from-purple-500 to-violet-500';
    default:
      return 'bg-gradient-to-br from-amber-500 to-orange-500';
  }
}

function getCategoryIcon(category: WasteCategory): string {
  switch (category) {
    case 'toxic':
      return '☢️';
    case 'eco':
      return '♻️';
    default:
      return '❓';
  }
}