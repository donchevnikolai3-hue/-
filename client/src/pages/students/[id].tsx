import { useParams } from "wouter";
import { useStudent } from "@/hooks/use-students";
import { useGrades, useCreateGrade } from "@/hooks/use-grades";
import { useAbsences, useCreateAbsence, useExcuseAbsence } from "@/hooks/use-absences";
import { useRemarks, useCreateRemark } from "@/hooks/use-remarks";
import { useSubjects } from "@/hooks/use-subjects";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { GradeBadge } from "@/components/GradeBadge";
import { UserCircle2, Plus, Calendar as CalendarIcon, AlertTriangle, FileText, CheckCircle2 } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useState } from "react";
import { insertGradeSchema, insertAbsenceSchema, insertRemarkSchema } from "@shared/routes";
import { format } from "date-fns";
import { bg } from "date-fns/locale";
import { useToast } from "@/hooks/use-toast";

export default function StudentProfile() {
  const { id } = useParams<{ id: string }>();
  const studentId = parseInt(id);
  
  const { data: student, isLoading: loadingStudent } = useStudent(studentId);
  const { data: subjects = [] } = useSubjects();
  const { data: grades = [] } = useGrades(studentId);
  const { data: absences = [] } = useAbsences(studentId);
  const { data: remarks = [] } = useRemarks(studentId);

  const getSubjectName = (id: number) => subjects.find(s => s.id === id)?.name || "Неизвестен";

  if (loadingStudent) return <div className="p-12 text-center">Зареждане на профил...</div>;
  if (!student) return <div className="p-12 text-center text-destructive">Ученикът не е намерен</div>;

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <div className="flex flex-col md:flex-row gap-6 items-start md:items-center bg-card p-6 rounded-2xl shadow-lg border border-border/50">
        <div className="h-24 w-24 rounded-2xl bg-gradient-to-br from-primary to-primary/60 flex items-center justify-center text-3xl font-bold text-white shadow-inner">
          {student.firstName[0]}{student.lastName[0]}
        </div>
        <div className="flex-1">
          <h1 className="text-3xl font-display font-bold text-foreground">
            {student.firstName} {student.lastName}
          </h1>
          <div className="flex flex-wrap gap-3 mt-3">
            <Badge variant="secondary" className="px-3 py-1 text-sm bg-primary/10 text-primary">Клас: {student.className}</Badge>
            <Badge variant="outline" className="px-3 py-1 text-sm">Номер: {student.number}</Badge>
          </div>
        </div>
      </div>

      <Tabs defaultValue="grades" className="w-full">
        <TabsList className="grid grid-cols-3 w-full max-w-2xl bg-muted/50 p-1 rounded-xl">
          <TabsTrigger value="grades" className="rounded-lg data-[state=active]:bg-card data-[state=active]:shadow-sm">Оценки</TabsTrigger>
          <TabsTrigger value="absences" className="rounded-lg data-[state=active]:bg-card data-[state=active]:shadow-sm">Отсъствия</TabsTrigger>
          <TabsTrigger value="remarks" className="rounded-lg data-[state=active]:bg-card data-[state=active]:shadow-sm">Забележки</TabsTrigger>
        </TabsList>

        <div className="mt-6">
          <TabsContent value="grades" className="m-0">
            <GradesTab studentId={studentId} grades={grades} subjects={subjects} getSubjectName={getSubjectName} />
          </TabsContent>
          <TabsContent value="absences" className="m-0">
            <AbsencesTab studentId={studentId} absences={absences} subjects={subjects} getSubjectName={getSubjectName} />
          </TabsContent>
          <TabsContent value="remarks" className="m-0">
            <RemarksTab studentId={studentId} remarks={remarks} subjects={subjects} getSubjectName={getSubjectName} />
          </TabsContent>
        </div>
      </Tabs>
    </div>
  );
}

// --- GRADES TAB ---
function GradesTab({ studentId, grades, subjects, getSubjectName }: any) {
  const [open, setOpen] = useState(false);
  const { mutate: createGrade, isPending } = useCreateGrade();
  const { toast } = useToast();
  
  const formSchema = insertGradeSchema.extend({
    subjectId: z.coerce.number().min(1, "Изберете предмет"),
    value: z.coerce.number().min(2).max(6),
  });
  
  const form = useForm({
    resolver: zodResolver(formSchema),
    defaultValues: { studentId, subjectId: 0, value: 6, type: "Текуща" }
  });

  const onSubmit = (data: z.infer<typeof formSchema>) => {
    createGrade(data, {
      onSuccess: () => {
        toast({ title: "Успешно", description: "Оценката е въведена." });
        setOpen(false);
        form.reset({ studentId, subjectId: 0, value: 6, type: "Текуща" });
      }
    });
  };

  return (
    <Card className="shadow-lg border-border/50 overflow-hidden">
      <CardHeader className="bg-muted/10 border-b flex flex-row items-center justify-between py-4">
        <div>
          <CardTitle>Текущи оценки</CardTitle>
          <CardDescription>Всички оценки на ученика по предмети</CardDescription>
        </div>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button className="shadow-md shadow-primary/20"><Plus className="mr-2 h-4 w-4"/> Добави оценка</Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Въвеждане на нова оценка</DialogTitle>
            </DialogHeader>
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 pt-4">
                <FormField control={form.control} name="subjectId" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Предмет</FormLabel>
                    <Select onValueChange={field.onChange} defaultValue={field.value ? String(field.value) : undefined}>
                      <FormControl><SelectTrigger><SelectValue placeholder="Изберете предмет" /></SelectTrigger></FormControl>
                      <SelectContent>
                        {subjects.map((s: any) => <SelectItem key={s.id} value={String(s.id)}>{s.name}</SelectItem>)}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )} />
                <div className="grid grid-cols-2 gap-4">
                  <FormField control={form.control} name="value" render={({ field }) => (
                    <FormItem>
                      <FormLabel>Оценка</FormLabel>
                      <Select onValueChange={field.onChange} defaultValue={String(field.value)}>
                        <FormControl><SelectTrigger><SelectValue /></SelectTrigger></FormControl>
                        <SelectContent>
                          {[6,5,4,3,2].map(v => <SelectItem key={v} value={String(v)}>{v}</SelectItem>)}
                        </SelectContent>
                      </Select>
                    </FormItem>
                  )} />
                  <FormField control={form.control} name="type" render={({ field }) => (
                    <FormItem>
                      <FormLabel>Вид</FormLabel>
                      <Select onValueChange={field.onChange} defaultValue={field.value}>
                        <FormControl><SelectTrigger><SelectValue /></SelectTrigger></FormControl>
                        <SelectContent>
                          <SelectItem value="Текуща">Текуща</SelectItem>
                          <SelectItem value="Срочна">Срочна</SelectItem>
                          <SelectItem value="Годишна">Годишна</SelectItem>
                        </SelectContent>
                      </Select>
                    </FormItem>
                  )} />
                </div>
                <Button type="submit" className="w-full mt-4" disabled={isPending}>Запази оценка</Button>
              </form>
            </Form>
          </DialogContent>
        </Dialog>
      </CardHeader>
      <CardContent className="p-0">
        {grades.length === 0 ? (
          <div className="p-12 text-center text-muted-foreground">Ученикът няма въведени оценки.</div>
        ) : (
          <div className="divide-y">
            {subjects.filter((s:any) => grades.some((g:any) => g.subjectId === s.id)).map((subject: any) => (
              <div key={subject.id} className="p-4 sm:px-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-muted/5 transition-colors">
                <div className="font-semibold min-w-[150px]">{subject.name}</div>
                <div className="flex flex-wrap gap-2 flex-1">
                  {grades.filter((g:any) => g.subjectId === subject.id).map((grade: any) => (
                    <div key={grade.id} className="group relative flex flex-col items-center">
                      <GradeBadge value={grade.value} />
                      <span className="text-[10px] text-muted-foreground mt-1 opacity-0 group-hover:opacity-100 transition-opacity absolute -bottom-4 whitespace-nowrap">
                        {format(new Date(grade.date), "dd MMM", { locale: bg })}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

// --- ABSENCES TAB ---
function AbsencesTab({ studentId, absences, subjects, getSubjectName }: any) {
  const [open, setOpen] = useState(false);
  const { mutate: createAbsence, isPending } = useCreateAbsence();
  const { mutate: excuseAbsence } = useExcuseAbsence();
  const { toast } = useToast();
  
  const formSchema = insertAbsenceSchema.extend({
    subjectId: z.coerce.number().min(1, "Изберете предмет"),
  });
  
  const form = useForm({
    resolver: zodResolver(formSchema),
    defaultValues: { studentId, subjectId: 0, value: "1", isExcused: false }
  });

  const onSubmit = (data: z.infer<typeof formSchema>) => {
    createAbsence(data, {
      onSuccess: () => {
        toast({ title: "Успешно", description: "Отсъствието е въведено." });
        setOpen(false);
        form.reset({ studentId, subjectId: 0, value: "1", isExcused: false });
      }
    });
  };

  return (
    <Card className="shadow-lg border-border/50 overflow-hidden">
      <CardHeader className="bg-muted/10 border-b flex flex-row items-center justify-between py-4">
        <div>
          <CardTitle>Отсъствия</CardTitle>
          <CardDescription>Списък с натрупани отсъствия</CardDescription>
        </div>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button variant="outline" className="border-primary/20 text-primary hover:bg-primary/10">
              <Plus className="mr-2 h-4 w-4"/> Въведи отсъствие
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Въвеждане на отсъствие</DialogTitle>
            </DialogHeader>
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 pt-4">
                <FormField control={form.control} name="subjectId" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Предмет</FormLabel>
                    <Select onValueChange={field.onChange} defaultValue={field.value ? String(field.value) : undefined}>
                      <FormControl><SelectTrigger><SelectValue placeholder="Изберете предмет" /></SelectTrigger></FormControl>
                      <SelectContent>
                        {subjects.map((s: any) => <SelectItem key={s.id} value={String(s.id)}>{s.name}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  </FormItem>
                )} />
                <FormField control={form.control} name="value" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Стойност</FormLabel>
                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                      <FormControl><SelectTrigger><SelectValue /></SelectTrigger></FormControl>
                      <SelectContent>
                        <SelectItem value="1">1 (Цяло)</SelectItem>
                        <SelectItem value="1/3">1/3 (Закъснение)</SelectItem>
                        <SelectItem value="1/2">1/2 (Без униформа)</SelectItem>
                      </SelectContent>
                    </Select>
                  </FormItem>
                )} />
                <Button type="submit" className="w-full mt-4" disabled={isPending}>Запази</Button>
              </form>
            </Form>
          </DialogContent>
        </Dialog>
      </CardHeader>
      <CardContent className="p-0">
        {absences.length === 0 ? (
          <div className="p-12 text-center text-muted-foreground flex flex-col items-center">
            <CheckCircle2 className="h-12 w-12 text-emerald-500/50 mb-3" />
            <p>Ученикът няма отсъствия. Чудесно!</p>
          </div>
        ) : (
          <div className="divide-y">
            {absences.map((absence: any) => (
              <div key={absence.id} className="p-4 sm:px-6 flex items-center justify-between hover:bg-muted/5 transition-colors">
                <div className="flex flex-col gap-1">
                  <div className="flex items-center gap-2">
                    <Badge variant={absence.isExcused ? "outline" : "destructive"} className={absence.isExcused ? "text-emerald-600 border-emerald-200 bg-emerald-50" : ""}>
                      {absence.value}
                    </Badge>
                    <span className="font-semibold text-foreground">{getSubjectName(absence.subjectId)}</span>
                  </div>
                  <div className="text-sm text-muted-foreground flex items-center gap-1">
                    <CalendarIcon className="h-3 w-3" />
                    {format(new Date(absence.date), "dd MMMM yyyy", { locale: bg })}
                  </div>
                </div>
                <div>
                  {!absence.isExcused ? (
                    <Button variant="ghost" size="sm" onClick={() => excuseAbsence({ id: absence.id, studentId })}>
                      Извини
                    </Button>
                  ) : (
                    <span className="text-xs font-medium text-emerald-600 bg-emerald-100 px-2 py-1 rounded-full">Извинено</span>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

// --- REMARKS TAB ---
function RemarksTab({ studentId, remarks, subjects, getSubjectName }: any) {
  const [open, setOpen] = useState(false);
  const { mutate: createRemark, isPending } = useCreateRemark();
  const { toast } = useToast();
  
  const formSchema = insertRemarkSchema.extend({
    subjectId: z.coerce.number().min(1, "Изберете предмет"),
  });
  
  const form = useForm({
    resolver: zodResolver(formSchema),
    defaultValues: { studentId, subjectId: 0, content: "" }
  });

  const onSubmit = (data: z.infer<typeof formSchema>) => {
    createRemark(data, {
      onSuccess: () => {
        toast({ title: "Успешно", description: "Забележката е въведена." });
        setOpen(false);
        form.reset({ studentId, subjectId: 0, content: "" });
      }
    });
  };

  return (
    <Card className="shadow-lg border-border/50 overflow-hidden">
      <CardHeader className="bg-muted/10 border-b flex flex-row items-center justify-between py-4">
        <div>
          <CardTitle>Забележки / Отзиви</CardTitle>
          <CardDescription>Вписани коментари за поведението и участието</CardDescription>
        </div>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button variant="secondary" className="bg-amber-100 text-amber-800 hover:bg-amber-200">
              <AlertTriangle className="mr-2 h-4 w-4"/> Добави забележка
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Въвеждане на забележка</DialogTitle>
            </DialogHeader>
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 pt-4">
                <FormField control={form.control} name="subjectId" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Предмет</FormLabel>
                    <Select onValueChange={field.onChange} defaultValue={field.value ? String(field.value) : undefined}>
                      <FormControl><SelectTrigger><SelectValue placeholder="Изберете предмет" /></SelectTrigger></FormControl>
                      <SelectContent>
                        {subjects.map((s: any) => <SelectItem key={s.id} value={String(s.id)}>{s.name}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  </FormItem>
                )} />
                <FormField control={form.control} name="content" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Текст на забележката</FormLabel>
                    <FormControl>
                      <Textarea placeholder="Опишете ситуацията..." className="resize-none" {...field} />
                    </FormControl>
                  </FormItem>
                )} />
                <Button type="submit" className="w-full mt-4" disabled={isPending}>Запази</Button>
              </form>
            </Form>
          </DialogContent>
        </Dialog>
      </CardHeader>
      <CardContent className="p-0">
        {remarks.length === 0 ? (
          <div className="p-12 text-center text-muted-foreground flex flex-col items-center">
            <FileText className="h-12 w-12 text-muted-foreground/30 mb-3" />
            <p>Няма въведени забележки.</p>
          </div>
        ) : (
          <div className="divide-y">
            {remarks.map((remark: any) => (
              <div key={remark.id} className="p-4 sm:px-6 flex flex-col gap-2 hover:bg-muted/5 transition-colors">
                <div className="flex justify-between items-start">
                  <span className="font-semibold text-foreground bg-secondary px-2 py-0.5 rounded text-sm">{getSubjectName(remark.subjectId)}</span>
                  <span className="text-xs text-muted-foreground flex items-center gap-1">
                    <CalendarIcon className="h-3 w-3" />
                    {format(new Date(remark.date), "dd.MM.yyyy", { locale: bg })}
                  </span>
                </div>
                <p className="text-foreground mt-1 bg-background border rounded-lg p-3 shadow-sm">{remark.content}</p>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
