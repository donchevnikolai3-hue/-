import { useTests, useCreateTest } from "@/hooks/use-tests";
import { useSubjects } from "@/hooks/use-subjects";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Calendar as CalendarIcon, Plus, FileSpreadsheet } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useState } from "react";
import { insertTestSchema } from "@shared/routes";
import { format } from "date-fns";
import { bg } from "date-fns/locale";
import { useToast } from "@/hooks/use-toast";
import { Badge } from "@/components/ui/badge";

export default function TestsPage() {
  const { data: tests, isLoading: testsLoading } = useTests();
  const { data: subjects = [] } = useSubjects();
  const { mutate: createTest, isPending } = useCreateTest();
  const [open, setOpen] = useState(false);
  const { toast } = useToast();

  const getSubjectName = (id: number) => subjects.find(s => s.id === id)?.name || "Неизвестен";

  const formSchema = insertTestSchema.extend({
    subjectId: z.coerce.number().min(1, "Изберете предмет"),
    date: z.coerce.date(),
  });
  
  const form = useForm({
    resolver: zodResolver(formSchema),
    defaultValues: { subjectId: 0, title: "", date: new Date() }
  });

  const onSubmit = (data: z.infer<typeof formSchema>) => {
    createTest(data, {
      onSuccess: () => {
        toast({ title: "Успешно", description: "Тестът е насрочен." });
        setOpen(false);
        form.reset();
      }
    });
  };

  const sortedTests = tests ? [...tests].sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime()) : [];

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-end gap-4">
        <div>
          <h1 className="text-3xl font-display font-bold tracking-tight text-foreground">График на тестовете</h1>
          <p className="text-muted-foreground mt-1">Планирани контролни и класни работи</p>
        </div>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button className="shadow-lg shadow-primary/25"><Plus className="mr-2 h-4 w-4"/> Насрочи тест</Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Насрочване на нов тест</DialogTitle>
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
                <FormField control={form.control} name="title" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Тема / Заглавие</FormLabel>
                    <FormControl>
                      <Input placeholder="Напр. Входно ниво, Дроби..." {...field} />
                    </FormControl>
                  </FormItem>
                )} />
                <FormField control={form.control} name="date" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Дата</FormLabel>
                    <FormControl>
                      <Input type="date" {...field} value={field.value ? new Date(field.value).toISOString().split('T')[0] : ''} onChange={e => field.onChange(new Date(e.target.value))} />
                    </FormControl>
                  </FormItem>
                )} />
                <Button type="submit" className="w-full mt-4" disabled={isPending}>Запази в графика</Button>
              </form>
            </Form>
          </DialogContent>
        </Dialog>
      </div>

      <Card className="shadow-lg border-border/50">
        <CardContent className="p-0">
          {testsLoading ? (
            <div className="p-12 text-center text-muted-foreground">Зареждане на график...</div>
          ) : sortedTests.length === 0 ? (
            <div className="p-12 text-center text-muted-foreground flex flex-col items-center">
              <FileSpreadsheet className="h-12 w-12 text-muted-foreground/30 mb-3" />
              <p>Няма насрочени тестове.</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader className="bg-muted/30">
                  <TableRow>
                    <TableHead className="w-[150px] font-semibold">Дата</TableHead>
                    <TableHead className="font-semibold">Предмет</TableHead>
                    <TableHead className="font-semibold">Тема</TableHead>
                    <TableHead className="text-right font-semibold">Статус</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {sortedTests.map((test) => {
                    const testDate = new Date(test.date);
                    const isPast = testDate < new Date(new Date().setHours(0,0,0,0));
                    
                    return (
                      <TableRow key={test.id} className="hover:bg-secondary/40 transition-colors">
                        <TableCell className="font-medium">
                          <div className="flex items-center gap-2 text-foreground">
                            <CalendarIcon className="h-4 w-4 text-muted-foreground" />
                            {format(testDate, "dd.MM.yyyy", { locale: bg })}
                          </div>
                        </TableCell>
                        <TableCell>
                          <Badge variant="outline" className="bg-background">
                            {getSubjectName(test.subjectId)}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-foreground font-medium">
                          {test.title}
                        </TableCell>
                        <TableCell className="text-right">
                          {isPast ? (
                            <Badge variant="secondary" className="text-muted-foreground">Минал</Badge>
                          ) : (
                            <Badge variant="default" className="bg-blue-500/10 text-blue-600 hover:bg-blue-500/20 border-blue-200 border">Предстоящ</Badge>
                          )}
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
