import React, { useState, useRef, useEffect } from 'react';
import { Paperclip, Send, Square, ChevronDown } from 'lucide-react';

interface ChatInputProps {
    onSend: (message: string, files: File[]) => void;
    onStop: () => void;
    isProcessing: boolean;
    selectedModel: string;
    onModelChange: (model: string) => void;
    disabled?: boolean;
}

export const ChatInput: React.FC<ChatInputProps> = ({
    onSend,
    onStop,
    isProcessing,
    selectedModel,
    onModelChange: _onModelChange,
    disabled = false,
}) => {
    const [message, setMessage] = useState('');
    const [files, setFiles] = useState<File[]>([]);
    const textareaRef = useRef<HTMLTextAreaElement>(null);
    const fileInputRef = useRef<HTMLInputElement>(null);

    // テキストエリアの高さを自動調整
    useEffect(() => {
        if (textareaRef.current) {
            textareaRef.current.style.height = 'auto';
            textareaRef.current.style.height = `${textareaRef.current.scrollHeight}px`;
        }
    }, [message]);

    const handleSend = () => {
        if ((message.trim() || files.length > 0) && !disabled) {
            onSend(message, files);
            setMessage('');
            setFiles([]);
            // Reset textarea height
            if (textareaRef.current) {
                textareaRef.current.style.height = 'auto';
            }
        }
    };

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files) {
            setFiles(Array.from(e.target.files));
        }
    };

    const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            handleSend();
        }
    };

    return (
        <div className="relative flex flex-col items-center w-full">

            {/* モデル選択チップ（入力バーの上に配置） */}
            <div className="mb-2 flex gap-2">
                <button
                    className="flex items-center gap-1 px-3 py-1 text-xs font-medium text-gray-600 bg-gray-100 hover:bg-gray-200 rounded-full transition-colors border border-gray-200"
                    onClick={() => {/* モデル選択ポップオーバーのトリガー - 将来の拡張用 */ }}
                    disabled={disabled}
                >
                    {selectedModel}
                    <ChevronDown size={14} />
                </button>
            </div>

            {/* メインのピル型入力バー */}
            <div className="w-full flex items-end gap-2 bg-[#f0f4f9] rounded-[28px] px-4 py-2 shadow-sm border border-transparent focus-within:bg-white focus-within:shadow-md focus-within:border-gray-200 transition-all">

                {/* ファイル添付ボタン */}
                <button
                    onClick={() => fileInputRef.current?.click()}
                    className="p-2 text-gray-600 hover:bg-gray-200 rounded-full transition-colors mb-1"
                    disabled={disabled}
                    type="button"
                >
                    <Paperclip size={20} />
                </button>
                <input
                    type="file"
                    ref={fileInputRef}
                    onChange={handleFileChange}
                    className="hidden"
                    multiple
                />

                {/* テキスト入力エリア */}
                <textarea
                    ref={textareaRef}
                    rows={1}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    onKeyDown={handleKeyDown}
                    placeholder="ここに質問を入力してください"
                    disabled={disabled}
                    className="flex-grow bg-transparent border-none focus:ring-0 resize-none py-3 text-gray-800 placeholder-gray-500 max-h-60 overflow-y-auto outline-none"
                />

                {/* 送信 / 停止ボタン */}
                <div className="flex items-center mb-1">
                    {isProcessing ? (
                        <button
                            onClick={onStop}
                            className="p-2 bg-gray-200 text-gray-800 rounded-full hover:bg-gray-300 transition-all shadow-sm"
                            type="button"
                        >
                            <Square size={20} fill="currentColor" />
                        </button>
                    ) : (
                        <button
                            onClick={handleSend}
                            disabled={(!message.trim() && files.length === 0) || disabled}
                            className={`p-2 rounded-full transition-all shadow-sm ${message.trim() || files.length > 0
                                ? 'bg-blue-600 text-white hover:bg-blue-700'
                                : 'bg-gray-300 text-gray-500 cursor-not-allowed'
                                }`}
                            type="button"
                        >
                            <Send size={20} />
                        </button>
                    )}
                </div>
            </div>

            {/* 添付ファイルのプレビュー表示 */}
            {files.length > 0 && (
                <div className="flex gap-2 mt-2 w-full px-4 overflow-x-auto">
                    {files.map((file, i) => (
                        <div key={i} className="text-[10px] bg-white border border-gray-200 rounded-md px-2 py-1 whitespace-nowrap shadow-sm">
                            {file.name}
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
};

export default ChatInput;
