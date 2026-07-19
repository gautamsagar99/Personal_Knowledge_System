import { useState, useEffect } from 'react';
import { Paperclip, X, Clock, Edit2, Eye, Bell } from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import DatePicker from 'react-datepicker';
import 'react-datepicker/dist/react-datepicker.css';

export interface Attachment {
  id: string;
  name: string;
}

export interface Note {
  id: string;
  title: string;
  content: string;
  type: 'note' | 'task' | 'reminder';
  created_at: string;
  updated_at: string;
  version: number;
  deleted: boolean;
  attachments?: Attachment[];
  dueDate?: string;
  reminderDate?: string;
  reminderSent?: boolean;
  isReminderEnabled?: boolean;
}

interface EditorProps {
  item: Note | null;
  onUpdate: (item: Note) => void;
  vaultPath: string;
}

export function Editor({ item, onUpdate, vaultPath }: EditorProps) {
  const [currentTitle, setCurrentTitle] = useState('');
  const [currentContent, setCurrentContent] = useState('');
  const [isPreview, setIsPreview] = useState(false);

  useEffect(() => {
    if (item) {
      setCurrentTitle(item.title || '');
      setCurrentContent(item.content || '');
    }
  }, [item?.id]); 

  // Auto-save logic
  useEffect(() => {
    if (!item) return;

    if (
      currentTitle !== item.title || 
      currentContent !== item.content
    ) {
      const timer = setTimeout(() => {
        onUpdate({
          ...item,
          title: currentTitle,
          content: currentContent,
          updated_at: new Date().toISOString(),
          version: item.version + 1,
        });
      }, 500); 
      
      return () => clearTimeout(timer);
    }
    return undefined;
  }, [currentTitle, currentContent, item, onUpdate]);

  if (!item) {
    return (
      <div className="flex-1 flex items-center justify-center bg-white dark:bg-zinc-950 text-gray-400 dark:text-zinc-600 transition-colors">
        <p>Select a note or task to view and edit.</p>
      </div>
    );
  }

  const handleAttach = async () => {
    try {
      const sourcePath = await window.api.pickAttachment();
      if (sourcePath) {
        const result = await window.api.copyAttachment({ sourcePath, vaultPath });
        if (result.success && result.fileName) {
          const newAttachment: Attachment = {
            id: result.fileName,
            name: result.fileName.split('-').slice(1).join('-')
          };
          const updatedAttachments = [...(item.attachments || []), newAttachment];
          onUpdate({
            ...item,
            attachments: updatedAttachments,
            updated_at: new Date().toISOString(),
            version: item.version + 1,
          });
        } else {
          alert("Failed to attach file: " + result.error);
        }
      }
    } catch (err: any) {
      alert("Error opening file picker: " + err.message);
      console.error(err);
    }
  };

  const handleRemoveAttachment = (attachmentId: string) => {
    const updatedAttachments = (item.attachments || []).filter(a => a.id !== attachmentId);
    onUpdate({
      ...item,
      attachments: updatedAttachments,
      updated_at: new Date().toISOString(),
      version: item.version + 1,
    });
  };

  return (
    <div className="flex-1 flex flex-col bg-white dark:bg-zinc-950 overflow-hidden transition-colors">
      <div className="border-b border-gray-200 dark:border-zinc-800 p-4 flex items-center justify-between sticky top-0 bg-white/90 dark:bg-zinc-950/90 backdrop-blur-sm z-10 transition-colors">
        <div className="flex items-center text-xs text-gray-400 dark:text-zinc-500 space-x-4">
          <span className="flex items-center"><Clock className="w-3 h-3 mr-1"/> Last edited: {new Date(item.updated_at).toLocaleString()}</span>
        </div>
        <div className="flex items-center space-x-2">
          <button 
            onClick={() => setIsPreview(!isPreview)}
            className="inline-flex items-center justify-center p-2 text-gray-500 dark:text-zinc-400 hover:text-gray-900 dark:hover:text-zinc-100 hover:bg-gray-100 dark:hover:bg-zinc-900 rounded-md transition-colors"
            title={isPreview ? "Edit" : "Preview"}
          >
            {isPreview ? <Edit2 className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
          </button>
          <button 
            onClick={handleAttach}
            className="inline-flex items-center justify-center p-2 text-gray-500 dark:text-zinc-400 hover:text-gray-900 dark:hover:text-zinc-100 hover:bg-gray-100 dark:hover:bg-zinc-900 rounded-md transition-colors"
            title="Attach file"
          >
            <Paperclip className="h-4 w-4" />
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto w-full">
        <div className="p-8 max-w-4xl mx-auto w-full pb-32">
          <input 
            type="text" 
            value={currentTitle}
          onChange={(e) => setCurrentTitle(e.target.value)}
          className="w-full text-4xl font-bold border-none focus:outline-none focus:ring-0 placeholder:text-gray-300 dark:placeholder:text-zinc-700 text-gray-900 dark:text-zinc-100 mb-6 bg-transparent"
          placeholder="Title"
        />

        {item.type === 'reminder' && (
          <div className="flex flex-col sm:flex-row gap-4 mb-6 p-4 bg-gray-50 dark:bg-zinc-900/50 rounded-lg border border-gray-100 dark:border-zinc-800/50 items-center">
            <div className="flex-1">
              <label className="block text-xs font-medium text-gray-500 dark:text-zinc-400 mb-1 flex items-center">
                <Bell className="w-3 h-3 mr-1" /> Alert Time
              </label>
              <DatePicker
                selected={item.reminderDate ? new Date(item.reminderDate) : null}
                onChange={(date) => onUpdate({ ...item, reminderDate: date?.toISOString(), reminderSent: false, updated_at: new Date().toISOString(), version: item.version + 1 })}
                showTimeSelect
                timeFormat="HH:mm"
                timeIntervals={15}
                timeCaption="time"
                dateFormat="MMMM d, yyyy h:mm aa"
                className="w-full bg-white dark:bg-zinc-950 border border-gray-200 dark:border-zinc-800 rounded-md px-3 py-1.5 text-sm text-gray-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-blue-500/50 transition-colors"
                placeholderText="Select date and time"
              />
            </div>
              <div className="flex items-center space-x-2 mt-5">
                <label className="text-sm font-medium text-gray-700 dark:text-zinc-300">Enable Alert</label>
                <button
                  type="button"
                  onClick={() => onUpdate({ ...item, isReminderEnabled: item.isReminderEnabled === false ? true : false, updated_at: new Date().toISOString(), version: item.version + 1 })}
                  className={`relative inline-flex h-5 w-9 flex-shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none focus:ring-2 focus:ring-blue-500/50 ${item.isReminderEnabled !== false ? 'bg-blue-600' : 'bg-gray-200 dark:bg-zinc-700'}`}
                >
                  <span className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${item.isReminderEnabled !== false ? 'translate-x-4' : 'translate-x-0'}`} />
                </button>
              </div>
          </div>
        )}

        {item.attachments && item.attachments.length > 0 && (
          <div className="mb-6 flex flex-wrap gap-2">
            {item.attachments.map(att => (
              <div key={att.id} className="inline-flex items-center bg-gray-50 dark:bg-zinc-900 border border-gray-200 dark:border-zinc-800 rounded-md px-3 py-1.5 text-sm group">
                <Paperclip className="w-4 h-4 text-gray-400 dark:text-zinc-500 mr-2" />
                <span className="text-gray-700 dark:text-zinc-300 max-w-[200px] truncate">{att.name}</span>
                <button 
                  onClick={() => handleRemoveAttachment(att.id)}
                  className="ml-2 text-gray-400 dark:text-zinc-500 hover:text-red-500 dark:hover:text-red-400 opacity-0 group-hover:opacity-100 transition-opacity"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        )}

          {isPreview ? (
            <div className="prose dark:prose-invert prose-blue max-w-none w-full">
              <ReactMarkdown remarkPlugins={[remarkGfm]}>
                {currentContent || '*Nothing written yet...*'}
              </ReactMarkdown>
            </div>
          ) : (
            <textarea 
              value={currentContent}
              onChange={(e) => setCurrentContent(e.target.value)}
              className="w-full h-full min-h-[500px] border-none focus:outline-none focus:ring-0 resize-none text-lg text-gray-800 dark:text-zinc-300 leading-relaxed placeholder:text-gray-300 dark:placeholder:text-zinc-700 bg-transparent"
              placeholder="Start writing..."
            />
          )}
        </div>
      </div>
    </div>
  );
}
