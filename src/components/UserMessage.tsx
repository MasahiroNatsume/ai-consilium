import { User } from 'lucide-react';

interface UserMessageProps {
    message: string;
}

export function UserMessage({ message }: UserMessageProps) {
    return (
        <div className="flex gap-3 p-3 bg-blue-900/30 backdrop-blur-sm rounded-lg mb-2 ml-4 border border-blue-500/20 animate-in fade-in slide-in-from-bottom-2">
            <div className="flex-1 text-right">
                <div className="text-xs font-bold mb-1 text-blue-400 opacity-80">
                    User
                </div>
                <div className="text-sm text-gray-200 whitespace-pre-wrap leading-relaxed">
                    {message}
                </div>
            </div>
            <div className="mt-1 text-blue-400">
                <User size={24} />
            </div>
        </div>
    );
}
