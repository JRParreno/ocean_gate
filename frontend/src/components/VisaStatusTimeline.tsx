import React from 'react';
import { CheckCircle2, Clock, XCircle, Circle } from 'lucide-react';

export interface TimelineItem {
  status: string;
  label: string;
  completed: boolean;
  timestamp: string | null;
}

interface VisaStatusTimelineProps {
  timeline: TimelineItem[];
  currentStatus: string;
  processingStatus?: {
    isProcessing: boolean;
    daysElapsed: number;
    daysRemaining: number;
    shouldAdvance: boolean;
    status: 'PENDING' | 'PROCESSING' | 'COMPLETED' | 'N/A';
  };
  nextSteps?: string[];
}

const VisaStatusTimeline: React.FC<VisaStatusTimelineProps> = ({
  timeline,
  currentStatus,
  processingStatus,
  nextSteps,
}) => {
  const getStatusIcon = (item: TimelineItem, isCurrent: boolean) => {
    if (item.completed) {
      return <CheckCircle2 className="w-5 h-5 text-green-600" />;
    }
    if (isCurrent) {
      return <Clock className="w-5 h-5 text-blue-600 animate-pulse" />;
    }
    return <Circle className="w-5 h-5 text-gray-400" />;
  };

  const formatDate = (timestamp: string | null): string => {
    if (!timestamp) return '';
    return new Date(timestamp).toLocaleString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  return (
    <div className="space-y-4">
      <h3 className="text-lg font-semibold text-gray-800">Application Timeline</h3>
      
      {/* Processing Status Banner */}
      {processingStatus?.isProcessing && processingStatus.status === 'PROCESSING' && (
        <div className="p-4 bg-blue-50 border border-blue-200 rounded-lg">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-blue-800">Processing Time</p>
              <p className="text-sm text-blue-700">
                {processingStatus.daysRemaining > 0
                  ? `${processingStatus.daysRemaining} day${processingStatus.daysRemaining !== 1 ? 's' : ''} remaining`
                  : 'Processing period completed'}
              </p>
            </div>
            <div className="text-2xl font-bold text-blue-600">
              {processingStatus.daysRemaining > 0 ? processingStatus.daysRemaining : '0'}
            </div>
          </div>
        </div>
      )}

      {/* Timeline */}
      <div className="relative">
        <div className="absolute left-5 top-0 bottom-0 w-0.5 bg-gray-200"></div>
        <div className="space-y-6">
          {timeline.map((item, index) => {
            const isCurrent = item.status === currentStatus && !item.completed;
            const isUpcoming = !item.completed && !isCurrent && timeline.slice(0, index).some(t => !t.completed);

            return (
              <div key={item.status} className="relative flex items-start gap-4">
                <div className={`relative z-10 ${item.completed ? 'bg-green-600' : isCurrent ? 'bg-blue-600' : 'bg-gray-300'} rounded-full p-1`}>
                  {getStatusIcon(item, isCurrent)}
                </div>
                <div className={`flex-1 pt-0.5 ${isUpcoming ? 'opacity-50' : ''}`}>
                  <div className="flex items-center justify-between">
                    <div>
                      <p className={`font-medium ${item.completed ? 'text-green-700' : isCurrent ? 'text-blue-700' : 'text-gray-500'}`}>
                        {item.label}
                      </p>
                      {item.timestamp && (
                        <p className="text-xs text-gray-500 mt-0.5">{formatDate(item.timestamp)}</p>
                      )}
                    </div>
                    {isCurrent && (
                      <span className="px-2 py-1 text-xs font-medium bg-blue-100 text-blue-800 rounded-full">
                        Current
                      </span>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Next Steps */}
      {nextSteps && nextSteps.length > 0 && (
        <div className="mt-6 p-4 bg-gray-50 border border-gray-200 rounded-lg">
          <h4 className="text-sm font-medium text-gray-800 mb-2">Next Steps:</h4>
          <ul className="space-y-1">
            {nextSteps.map((step, index) => (
              <li key={index} className="text-sm text-gray-700 flex items-start gap-2">
                <span className="text-blue-600 mt-0.5">•</span>
                <span>{step}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
};

export default VisaStatusTimeline;

