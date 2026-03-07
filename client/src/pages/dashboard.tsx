import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Users, BookOpen, AlertTriangle, CalendarDays } from "lucide-react";
import { useStudents } from "@/hooks/use-students";
import { useTests } from "@/hooks/use-tests";
import { Link } from "wouter";
import { Button } from "@/components/ui/button";

export default function Dashboard() {
  const { data: students, isLoading: isLoadingStudents } = useStudents();
  const { data: tests, isLoading: isLoadingTests } = useTests();

  const upcomingTests = tests?.filter(t => new Date(t.date) >= new Date()).slice(0, 3) || [];

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div>
        <h1 className="text-3xl font-display font-bold tracking-tight text-foreground">Табло</h1>
        <p className="text-muted-foreground mt-1 text-lg">Общ преглед на учебния процес</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <Card className="shadow-md shadow-primary/5 border-border/50 hover:shadow-lg transition-all duration-300">
          <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
            <CardTitle className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">Ученици</CardTitle>
            <div className="h-10 w-10 bg-primary/10 rounded-full flex items-center justify-center">
              <Users className="h-5 w-5 text-primary" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-display font-bold">{isLoadingStudents ? "..." : students?.length || 0}</div>
            <p className="text-xs text-muted-foreground mt-1">Регистрирани в системата</p>
          </CardContent>
        </Card>
        
        <Card className="shadow-md shadow-blue-500/5 border-border/50 hover:shadow-lg transition-all duration-300">
          <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
            <CardTitle className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">Предстоящи Тестове</CardTitle>
            <div className="h-10 w-10 bg-blue-500/10 rounded-full flex items-center justify-center">
              <CalendarDays className="h-5 w-5 text-blue-600" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-display font-bold">{isLoadingTests ? "..." : upcomingTests.length}</div>
            <p className="text-xs text-muted-foreground mt-1">За следващите 30 дни</p>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <Card className="shadow-lg shadow-black/5 border-border/50 flex flex-col">
          <CardHeader className="border-b bg-muted/20 pb-4">
            <CardTitle className="flex items-center gap-2 text-lg">
              <Users className="h-5 w-5 text-primary" />
              Бърз достъп до ученици
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0 flex-1 flex flex-col">
            {isLoadingStudents ? (
              <div className="p-8 text-center text-muted-foreground">Зареждане...</div>
            ) : students?.slice(0, 5).map((s, i) => (
              <Link key={s.id} href={`/students/${s.id}`}>
                <div className={`
                  flex items-center justify-between p-4 cursor-pointer hover:bg-secondary/60 transition-colors
                  ${i !== 0 ? 'border-t border-border/50' : ''}
                `}>
                  <div className="flex items-center gap-4">
                    <div className="h-10 w-10 rounded-full bg-primary/10 text-primary flex items-center justify-center font-bold">
                      {s.firstName[0]}{s.lastName[0]}
                    </div>
                    <div>
                      <p className="font-semibold text-foreground">{s.firstName} {s.lastName}</p>
                      <p className="text-sm text-muted-foreground">Клас: {s.className} • Номер: {s.number}</p>
                    </div>
                  </div>
                </div>
              </Link>
            ))}
            <div className="p-4 mt-auto border-t bg-muted/10">
              <Link href="/students">
                <Button variant="outline" className="w-full">Виж всички ученици</Button>
              </Link>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
