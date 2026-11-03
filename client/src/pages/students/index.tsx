import { useStudents } from "@/hooks/use-students";
import { useClasses } from "@/hooks/use-classes";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Search, UserSquare2, ArrowRight } from "lucide-react";
import { Link } from "wouter";
import { useState } from "react";
import { Badge } from "@/components/ui/badge";

export default function StudentsPage() {
  const { data: students, isLoading } = useStudents();
  const { data: classes = [] } = useClasses();
  const [searchTerm, setSearchTerm] = useState("");

  const filteredStudents = students?.filter((s) => {
    const className = classes.find((cls) => cls.id === s.classId)?.name ?? "";
    return `${s.firstName} ${s.lastName}`.toLowerCase().includes(searchTerm.toLowerCase()) ||
      className.toLowerCase().includes(searchTerm.toLowerCase());
  }) || [];

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-end gap-4">
        <div>
          <h1 className="text-3xl font-display font-bold tracking-tight text-foreground">Списък Ученици</h1>
          <p className="text-muted-foreground mt-1">Търсене и управление на ученическите профили</p>
        </div>
      </div>

      <Card className="shadow-lg shadow-black/5 border-border/50">
        <CardHeader className="pb-4 bg-muted/20 border-b">
          <div className="relative max-w-md">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input 
              placeholder="Търсене по име или клас..." 
              className="pl-10 bg-background border-border/60 focus-visible:ring-primary/20 focus-visible:border-primary"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
        </CardHeader>
        <CardContent className="p-0">
          {isLoading ? (
            <div className="p-12 text-center text-muted-foreground">Зареждане на ученици...</div>
          ) : filteredStudents.length === 0 ? (
            <div className="p-12 text-center text-muted-foreground flex flex-col items-center">
              <UserSquare2 className="h-12 w-12 text-muted-foreground/30 mb-3" />
              <p>Няма намерени ученици.</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader className="bg-muted/30">
                  <TableRow className="hover:bg-transparent">
                    <TableHead className="w-16 text-center font-semibold">№</TableHead>
                    <TableHead className="font-semibold">Име</TableHead>
                    <TableHead className="font-semibold">Фамилия</TableHead>
                    <TableHead className="font-semibold">Клас</TableHead>
                    <TableHead className="text-right pr-6 font-semibold">Действия</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredStudents.map((student) => (
                    <TableRow key={student.id} className="group hover:bg-secondary/40 transition-colors">
                      <TableCell className="text-center font-medium text-muted-foreground">
                        {student.number}
                      </TableCell>
                      <TableCell className="font-semibold text-foreground">
                        {student.firstName}
                      </TableCell>
                      <TableCell className="font-semibold text-foreground">
                        {student.lastName}
                      </TableCell>
                      <TableCell>
                        <Badge variant="secondary" className="font-medium bg-primary/10 text-primary hover:bg-primary/20">
                          {classes.find((cls) => cls.id === student.classId)?.name ?? "—"}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right pr-6">
                        <Link href={`/students/${student.id}`}>
                          <div className="inline-flex items-center gap-2 text-sm font-medium text-primary hover:text-primary/80 cursor-pointer transition-colors group-hover:translate-x-1">
                            Дневник <ArrowRight className="h-4 w-4" />
                          </div>
                        </Link>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
