package tr.belediye.ticket.infrastructure.resource;

import jakarta.annotation.security.RolesAllowed;
import jakarta.inject.Inject;
import jakarta.ws.rs.*;
import jakarta.ws.rs.core.MediaType;
import jakarta.ws.rs.core.Response;
import jakarta.ws.rs.core.StreamingOutput;
import org.apache.poi.ss.usermodel.CellStyle;
import org.apache.poi.ss.usermodel.FillPatternType;
import org.apache.poi.ss.usermodel.IndexedColors;
import org.apache.poi.ss.usermodel.Workbook;
import org.apache.poi.xssf.usermodel.XSSFWorkbook;
import tr.belediye.ticket.domain.entity.Ticket;
import tr.belediye.ticket.infrastructure.security.CurrentUser;

import java.time.format.DateTimeFormatter;
import java.util.List;

@Path("/api/reports")
@RolesAllowed({"ADMIN", "WORKER"})
public class ReportResource {

    @Inject CurrentUser currentUser;

    private static final DateTimeFormatter FMT = DateTimeFormatter.ofPattern("dd.MM.yyyy HH:mm");

    @GET
    @Path("/excel")
    @Produces("application/vnd.openxmlformats-officedocument.spreadsheetml.sheet")
    public Response exportExcel() {
        List<Ticket> tickets = getTickets();

        StreamingOutput stream = out -> {
            try (Workbook wb = new XSSFWorkbook()) {
                org.apache.poi.ss.usermodel.Sheet sheet = wb.createSheet("Talepler");

                CellStyle headerStyle = wb.createCellStyle();
                org.apache.poi.ss.usermodel.Font font = wb.createFont();
                font.setBold(true);
                headerStyle.setFont(font);
                headerStyle.setFillForegroundColor(IndexedColors.LIGHT_BLUE.getIndex());
                headerStyle.setFillPattern(FillPatternType.SOLID_FOREGROUND);

                String[] cols = {"ID", "Başlık", "Durum", "Öncelik",
                                 "Talep Eden", "Atanan Personel", "Departman",
                                 "Oluşturulma", "Güncellenme"};
                org.apache.poi.ss.usermodel.Row header = sheet.createRow(0);
                for (int i = 0; i < cols.length; i++) {
                    org.apache.poi.ss.usermodel.Cell cell = header.createCell(i);
                    cell.setCellValue(cols[i]);
                    cell.setCellStyle(headerStyle);
                    sheet.setColumnWidth(i, 5000);
                }

                int rowNum = 1;
                for (Ticket t : tickets) {
                    org.apache.poi.ss.usermodel.Row row = sheet.createRow(rowNum++);
                    row.createCell(0).setCellValue(t.id);
                    row.createCell(1).setCellValue(t.title);
                    row.createCell(2).setCellValue(t.status.name());
                    row.createCell(3).setCellValue(t.priority.name());
                    row.createCell(4).setCellValue(t.requester    != null ? t.requester.fullName    : "-");
                    row.createCell(5).setCellValue(t.assignedUser != null ? t.assignedUser.fullName : "-");
                    row.createCell(6).setCellValue(t.department   != null ? t.department.name       : "-");
                    row.createCell(7).setCellValue(t.createdAt    != null ? t.createdAt.format(FMT) : "");
                    row.createCell(8).setCellValue(t.updatedAt    != null ? t.updatedAt.format(FMT) : "");
                }

                wb.write(out);
            }
        };

        return Response.ok(stream)
                .header("Content-Disposition", "attachment; filename=\"talepler.xlsx\"")
                .build();
    }

    @GET
    @Path("/pdf")
    @Produces("application/pdf")
    public Response exportPdf() {
        List<Ticket> tickets = getTickets();

        StreamingOutput stream = out -> {
            com.lowagie.text.Document doc = new com.lowagie.text.Document(
                    com.lowagie.text.PageSize.A4.rotate());
            com.lowagie.text.pdf.PdfWriter.getInstance(doc, out);
            doc.open();

            com.lowagie.text.Font titleFont = com.lowagie.text.FontFactory.getFont(
                    com.lowagie.text.FontFactory.HELVETICA_BOLD, 14);
            com.lowagie.text.Font headerFont = com.lowagie.text.FontFactory.getFont(
                    com.lowagie.text.FontFactory.HELVETICA_BOLD, 9);
            com.lowagie.text.Font cellFont = com.lowagie.text.FontFactory.getFont(
                    com.lowagie.text.FontFactory.HELVETICA, 8);

            doc.add(new com.lowagie.text.Paragraph(
                    "Belediye İş Takip Sistemi — Talep Raporu", titleFont));
            doc.add(new com.lowagie.text.Paragraph(" "));

            com.lowagie.text.pdf.PdfPTable table =
                    new com.lowagie.text.pdf.PdfPTable(new float[]{1f, 4f, 2f, 1.5f, 2f, 2f});
            table.setWidthPercentage(100);

            String[] headers = {"ID", "Başlık", "Durum", "Öncelik", "Talep Eden", "Atanan"};
            for (String h : headers) {
                com.lowagie.text.pdf.PdfPCell cell = new com.lowagie.text.pdf.PdfPCell(
                        new com.lowagie.text.Phrase(h, headerFont));
                cell.setBackgroundColor(new java.awt.Color(41, 98, 255));
                cell.setHorizontalAlignment(com.lowagie.text.Element.ALIGN_CENTER);
                table.addCell(cell);
            }

            for (Ticket t : tickets) {
                table.addCell(new com.lowagie.text.Phrase(String.valueOf(t.id), cellFont));
                table.addCell(new com.lowagie.text.Phrase(t.title, cellFont));
                table.addCell(new com.lowagie.text.Phrase(t.status.name(), cellFont));
                table.addCell(new com.lowagie.text.Phrase(t.priority.name(), cellFont));
                table.addCell(new com.lowagie.text.Phrase(
                        t.requester    != null ? t.requester.fullName    : "-", cellFont));
                table.addCell(new com.lowagie.text.Phrase(
                        t.assignedUser != null ? t.assignedUser.fullName : "-", cellFont));
            }

            doc.add(table);
            doc.close();
        };

        return Response.ok(stream)
                .header("Content-Disposition", "attachment; filename=\"talepler.pdf\"")
                .build();
    }

    private List<Ticket> getTickets() {
        Long deptId = currentUser.getDepartmentId();
        return deptId != null
                ? Ticket.findByDepartment(deptId)
                : Ticket.listAll();
    }
}
