package tr.belediye.ticket.application.dto;
import java.util.List;

public class DashboardStats {
    public long totalTickets;
    public long waitingTickets;
    public long inProgressTickets;
    public long doneTickets;
    public long cancelledTickets;
    public long urgentTickets;
    public List<WorkerStats> workerStats;
    public List<WeeklyCount> weeklyTrend;
}
