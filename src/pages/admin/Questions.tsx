import { useState } from 'react';
import { motion } from 'framer-motion';
import { HelpCircle, Plus, Pencil, Trash2, Globe, Calendar } from 'lucide-react';
import { Navigate } from 'react-router-dom';
import { AdminLayout } from '@/components/admin/AdminLayout';
import { useIsAdmin, useAdminEvents } from '@/hooks/useAdmin';
import { useAuth } from '@/hooks/useAuth';
import { 
  useAllRegistrationQuestions, 
  useCreateQuestion, 
  useUpdateQuestion, 
  useDeleteQuestion,
  RegistrationQuestion 
} from '@/hooks/useRegistrationQuestions';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
import { Switch } from '@/components/ui/switch';
import { Badge } from '@/components/ui/badge';
import { Textarea } from '@/components/ui/textarea';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';

export default function AdminQuestions() {
  const { user, isLoading: authLoading } = useAuth();
  const { data: isAdmin, isLoading: roleLoading } = useIsAdmin();
  const { data: questions, isLoading: questionsLoading } = useAllRegistrationQuestions();
  const { data: events } = useAdminEvents();
  const { mutate: createQuestion, isPending: isCreating } = useCreateQuestion();
  const { mutate: updateQuestion, isPending: isUpdating } = useUpdateQuestion();
  const { mutate: deleteQuestion, isPending: isDeleting } = useDeleteQuestion();

  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingQuestion, setEditingQuestion] = useState<RegistrationQuestion | null>(null);
  const [formData, setFormData] = useState({
    question: '',
    question_type: 'text' as RegistrationQuestion['question_type'],
    options: '',
    is_required: false,
    display_order: '0',
    event_id: '',
    is_active: true,
  });

  const resetForm = () => {
    setFormData({
      question: '',
      question_type: 'text',
      options: '',
      is_required: false,
      display_order: '0',
      event_id: '',
      is_active: true,
    });
    setEditingQuestion(null);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    const questionData = {
      question: formData.question,
      question_type: formData.question_type,
      options: formData.options ? formData.options.split('\n').map(o => o.trim()).filter(Boolean) : [],
      is_required: formData.is_required,
      display_order: parseInt(formData.display_order) || 0,
      event_id: formData.event_id || null,
      is_active: formData.is_active,
    };

    if (editingQuestion) {
      updateQuestion({ id: editingQuestion.id, ...questionData }, {
        onSuccess: () => {
          setIsDialogOpen(false);
          resetForm();
        },
      });
    } else {
      createQuestion(questionData, {
        onSuccess: () => {
          setIsDialogOpen(false);
          resetForm();
        },
      });
    }
  };

  const handleEdit = (question: any) => {
    setEditingQuestion(question);
    setFormData({
      question: question.question,
      question_type: question.question_type,
      options: Array.isArray(question.options) ? question.options.join('\n') : '',
      is_required: question.is_required,
      display_order: question.display_order.toString(),
      event_id: question.event_id || '',
      is_active: question.is_active,
    });
    setIsDialogOpen(true);
  };

  if (authLoading || roleLoading) {
    return (
      <AdminLayout title="Registration Questions">
        <Skeleton className="h-64 bg-white/5" />
      </AdminLayout>
    );
  }

  if (!user || !isAdmin) {
    return <Navigate to="/" replace />;
  }

  return (
    <AdminLayout title="Registration Questions">
      <div className="space-y-6">
        <div className="flex justify-between items-center">
          <p className="text-white/60">Manage custom questions for event registration</p>
          <Dialog open={isDialogOpen} onOpenChange={(open) => { setIsDialogOpen(open); if (!open) resetForm(); }}>
            <DialogTrigger asChild>
              <Button className="gap-2">
                <Plus className="w-4 h-4" />
                Add Question
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-md max-h-[90vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle>{editingQuestion ? 'Edit Question' : 'Add New Question'}</DialogTitle>
              </DialogHeader>
              <form onSubmit={handleSubmit} className="space-y-4 mt-4">
                <div>
                  <Label>Question</Label>
                  <Textarea
                    value={formData.question}
                    onChange={(e) => setFormData({ ...formData, question: e.target.value })}
                    placeholder="e.g., What is your T-shirt size?"
                    required
                  />
                </div>

                <div>
                  <Label>Question Type</Label>
                  <Select
                    value={formData.question_type}
                    onValueChange={(value: RegistrationQuestion['question_type']) => setFormData({ ...formData, question_type: value })}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="text">Text (Short answer)</SelectItem>
                      <SelectItem value="textarea">Text Area (Long answer)</SelectItem>
                      <SelectItem value="select">Dropdown Select</SelectItem>
                      <SelectItem value="radio">Radio Buttons</SelectItem>
                      <SelectItem value="checkbox">Checkboxes</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                {['select', 'radio', 'checkbox'].includes(formData.question_type) && (
                  <div>
                    <Label>Options (one per line)</Label>
                    <Textarea
                      value={formData.options}
                      onChange={(e) => setFormData({ ...formData, options: e.target.value })}
                      placeholder="Option 1&#10;Option 2&#10;Option 3"
                      rows={4}
                    />
                  </div>
                )}

                <div>
                  <Label>Event (Optional)</Label>
                  <Select
                    value={formData.event_id}
                    onValueChange={(value) => setFormData({ ...formData, event_id: value })}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Global (all events)" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="">Global (all events)</SelectItem>
                      {events?.map((event) => (
                        <SelectItem key={event.id} value={event.id}>
                          {event.title}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <Label>Display Order</Label>
                  <Input
                    type="number"
                    value={formData.display_order}
                    onChange={(e) => setFormData({ ...formData, display_order: e.target.value })}
                    placeholder="0"
                  />
                </div>

                <div className="flex items-center justify-between">
                  <Label>Required</Label>
                  <Switch
                    checked={formData.is_required}
                    onCheckedChange={(checked) => setFormData({ ...formData, is_required: checked })}
                  />
                </div>

                <div className="flex items-center justify-between">
                  <Label>Active</Label>
                  <Switch
                    checked={formData.is_active}
                    onCheckedChange={(checked) => setFormData({ ...formData, is_active: checked })}
                  />
                </div>

                <Button type="submit" className="w-full" disabled={isCreating || isUpdating}>
                  {editingQuestion ? 'Update Question' : 'Add Question'}
                </Button>
              </form>
            </DialogContent>
          </Dialog>
        </div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-white/5 backdrop-blur-xl rounded-2xl border border-white/10 overflow-hidden"
        >
          {questionsLoading ? (
            <div className="p-6 space-y-4">
              {[...Array(3)].map((_, i) => <Skeleton key={i} className="h-12 bg-white/5" />)}
            </div>
          ) : !questions?.length ? (
            <div className="p-12 text-center">
              <HelpCircle className="w-12 h-12 mx-auto text-white/30 mb-4" />
              <p className="text-white/60">No questions created yet</p>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow className="border-white/10">
                  <TableHead className="text-white/60">Order</TableHead>
                  <TableHead className="text-white/60">Question</TableHead>
                  <TableHead className="text-white/60">Type</TableHead>
                  <TableHead className="text-white/60">Scope</TableHead>
                  <TableHead className="text-white/60">Status</TableHead>
                  <TableHead className="text-white/60">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {questions.map((question: any) => (
                  <TableRow key={question.id} className="border-white/10">
                    <TableCell className="text-white/60">{question.display_order}</TableCell>
                    <TableCell className="text-white max-w-xs truncate">
                      {question.question}
                      {question.is_required && <span className="text-red-400 ml-1">*</span>}
                    </TableCell>
                    <TableCell className="text-white/80 capitalize">{question.question_type}</TableCell>
                    <TableCell>
                      {question.event_id ? (
                        <Badge variant="outline" className="gap-1">
                          <Calendar className="w-3 h-3" />
                          {question.events?.title || 'Event'}
                        </Badge>
                      ) : (
                        <Badge variant="secondary" className="gap-1">
                          <Globe className="w-3 h-3" />
                          Global
                        </Badge>
                      )}
                    </TableCell>
                    <TableCell>
                      <Badge variant={question.is_active ? 'default' : 'secondary'}>
                        {question.is_active ? 'Active' : 'Inactive'}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <div className="flex gap-2">
                        <Button size="icon" variant="ghost" onClick={() => handleEdit(question)}>
                          <Pencil className="w-4 h-4" />
                        </Button>
                        <Button 
                          size="icon" 
                          variant="ghost" 
                          className="text-red-400 hover:text-red-300"
                          onClick={() => deleteQuestion(question.id)}
                          disabled={isDeleting}
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </motion.div>
      </div>
    </AdminLayout>
  );
}
