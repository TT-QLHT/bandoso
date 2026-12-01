// =====================================================================
// TÍNH MỨC XỬ PHẠT – QUY TẮC PHƯỜNG (chuyển từ trang Claude sang GitHub 01/12/2026)
// Căn cứ: NĐ 339/2026/NĐ-CP, NĐ 123/2024/NĐ-CP (sửa bởi NĐ 281/2026/NĐ-CP).
// Mức phạt đã đối chiếu khớp với nguyên văn nghị định (bản ký số, chữ nhận dạng từ bản scan).
// Xuất window.QTP = {H, S, LV, pick} cho các mục Nội dung hành vi, Nguyên văn, Bản đồ vụ việc.
// =====================================================================
{
const INF=1e9, TODAY=new Date();
const LV={xd:"Trật tự xây dựng",htkt:"Hạ tầng kỹ thuật",nha:"Nhà ở",dat:"Đất đai"};
const CAP={xd:{cn:250,tc:500,tpcn:500,tptc:1000},htkt:{cn:75,tc:150,tpcn:150,tptc:300},nha:{cn:75,tc:150,tpcn:150,tptc:300},dat:{cn:250,tc:500,tpcn:500,tptc:1000}};
const TH={xd:2,htkt:1,nha:2,dat:2};
const VL25="Lập biên bản; buộc chấm dứt hành vi (Đ87.1); xác định đủ/không đủ điều kiện cấp phép để áp dụng Đ85 (35 ngày nhà riêng lẻ / 120 ngày công trình lớn); theo dõi hạn.";
const KP4="Đang thi công: buộc làm thủ tục cấp/điều chỉnh GPXD theo Đ85 (điểm c k14). Đã kết thúc: buộc phá dỡ phần vi phạm (điểm d k14).";
const H=[
{id:"25-1",lv:"xd",t:"Không che chắn, để rơi vãi VLXD, để VLXD sai nơi quy định (chủ đầu tư)",c:"k1 Đ25 NĐ 339",b:"tc",k:"nhom",r:[[3,5],[3,5],[15,20],[20,25]],bs:"Không",kp:"Buộc che chắn, thu gom, dọn VLXD rơi vãi, khôi phục khu vực bị ảnh hưởng (điểm a k14).",vl:"Lập biên bản, yêu cầu che chắn, dọn ngay."},
{id:"25-2",lv:"xd",t:"Không công khai giấy phép xây dựng tại công trình",c:"k2 Đ25 NĐ 339",b:"tc",k:"nhom",r:[[5,10],[10,20],[20,30],[30,40]],bs:"Không",kp:"Buộc công khai GPXD (điểm b k14).",vl:"Lập biên bản; kiểm tra GPXD gốc."},
{id:"25-3",lv:"xd",t:"Nhà riêng lẻ giảm diện tích, chiều cao, số tầng so với GPXD khi quy hoạch không cho giảm",c:"k3 Đ25 NĐ 339",b:"tc",k:"nhom",r:[[30,40],[50,70],[100,120],[120,140]],bs:"Không",kp:"Theo BPKHQ chung k5 Đ5 NĐ 339.",vl:"Đối chiếu GPXD, quy chế kiến trúc / thiết kế đô thị."},
{id:"25-4",lv:"xd",t:"Thi công sai nội dung GPXD sửa chữa, cải tạo, di dời, có thời hạn",c:"k4 Đ25 NĐ 339",b:"tc",k:"nhom",r:[[15,20],[25,30],[70,90],[90,110]],bs:"Không",kp:KP4,vl:VL25},
{id:"25-5",lv:"xd",t:"Thi công sai biện pháp, gây lún, nứt, hư hỏng HTKT / công trình lân cận, sập hoặc nguy cơ sập",c:"k5 Đ25 NĐ 339",b:"tc",k:"nhom",r:[[30,40],[50,60],[80,100],[100,120]],bs:"Không",kp:"BPKHQ chung; bồi thường thiệt hại theo thỏa thuận hoặc Tòa án (Đ87.2).",vl:"Lập biên bản, yêu cầu tạm dừng thi công, báo UBND phường; có thể trưng cầu giám định; di dời người, tài sản nếu nguy cơ sập; UBND phường tổ chức thỏa thuận bồi thường; đủ hồ sơ → 03 ngày thông báo cho thi công tiếp."},
{id:"25-6",lv:"xd",t:"Thi công sai nội dung GPXD xây mới",c:"k6 Đ25 NĐ 339",b:"tc",k:"nhom",r:[[30,40],[50,70],[100,120],[120,140]],bs:"Không",kp:KP4,vl:VL25},
{id:"25-7",lv:"xd",t:"Xây dựng không có giấy phép xây dựng mà phải có",c:"k7 Đ25 NĐ 339",b:"tc",k:"nhom",r:[[60,80],[80,100],[120,140],[140,160]],bs:"Không",kp:KP4,vl:VL25},
{id:"25-8",lv:"xd",t:"Thi công khi thiết kế không được thẩm định, phê duyệt hoặc điều chỉnh không đúng",c:"k8 Đ25 NĐ 339",b:"tc",k:"nhom",r:[[80,100],[80,100],[80,100],[80,100]],bs:"Không",kp:KP4,vl:VL25},
{id:"25-9",lv:"xd",t:"Xây dựng sai quy hoạch đô thị và nông thôn được duyệt",c:"k9 Đ25 NĐ 339",b:"tc",k:"nhom",r:[[80,100],[100,120],[160,180],[180,200]],bs:"Không",kp:"Buộc phá dỡ công trình, phần công trình vi phạm (điểm đ k14).",vl:"Lập biên bản; đối chiếu quy hoạch được duyệt; ra quyết định kèm buộc phá dỡ."},
{id:"25-10",lv:"xd",t:"Cơi nới, lấn chiếm diện tích, không gian của người khác, khu vực công cộng, sử dụng chung",c:"k10 Đ25 NĐ 339",b:"tc",k:"nhom",r:[[80,100],[100,120],[180,200],[200,220]],bs:"Không",kp:"Buộc phá dỡ công trình, phần công trình vi phạm (điểm đ k14).",vl:"Lập biên bản, đo phần cơi nới / lấn chiếm, chụp ảnh hiện trạng; quyết định kèm buộc phá dỡ."},
{id:"25-11",lv:"xd",t:"Tiếp tục vi phạm sau khi đã lập biên bản và đã yêu cầu chấm dứt (k4, 6–10)",c:"k11 Đ25 NĐ 339",b:"tc",k:"nhom",r:[[60,80],[80,100],[400,500],[500,600]],bs:"Tịch thu tang vật, phương tiện; tước GPXD 03–06 tháng (A), 06–09 tháng (B), 09–12 tháng (C, D).",kp:"Buộc phá dỡ (điểm đ k14); nộp lại giá trị tang vật đã tẩu tán (điểm e).",vl:"Lập biên bản mới; tạm giữ tang vật, phương tiện; xử lý cả nhà thầu theo k3 Đ26."},
{id:"25-12",lv:"xd",t:"Tái phạm hành vi k4, 6–10 Đ25, chưa đến mức truy cứu hình sự",c:"k12 Đ25 NĐ 339",b:"tc",k:"nhom",r:[[80,100],[100,120],[400,800],[800,1000]],bs:"Tịch thu tang vật, phương tiện; tước GPXD 03–12 tháng theo nhóm.",kp:"Buộc phá dỡ (điểm đ k14); nộp lại giá trị tang vật đã tẩu tán.",vl:"Kiểm tra quyết định xử phạt trước; xem xét dấu hiệu hình sự."},
{id:"26-1",lv:"xd",t:"Nhà thầu thi công không che chắn, rơi vãi VLXD",c:"k1 Đ26 NĐ 339",b:"tc",k:"nhom",r:[[3,5],[3,5],[15,20],[20,25]],bs:"Không",kp:"Buộc che chắn, thu gom, dọn VLXD, khôi phục khu vực (điểm a k5).",vl:"Lập biên bản đối với nhà thầu."},
{id:"26-2",lv:"xd",t:"Nhà thầu vi phạm quản lý chất lượng gây lún, nứt, hư hỏng công trình lân cận, HTKT",c:"k2 Đ26 NĐ 339",b:"tc",k:"nhom",r:[[30,40],[50,60],[80,100],[100,120]],bs:"Không",kp:"BPKHQ chung.",vl:"Xử lý song song chủ đầu tư theo k5 Đ25."},
{id:"26-3",lv:"xd",t:"Nhà thầu tiếp tục thi công khi chủ đầu tư đã bị lập biên bản",c:"k3 Đ26 NĐ 339",b:"tc",k:"nhom",r:[[80,100],[100,120],[160,180],[180,200]],bs:"Tịch thu tang vật, phương tiện.",kp:"Nộp lại giá trị tang vật đã tẩu tán (điểm b k5).",vl:"Lập biên bản nhà thầu; tạm giữ phương tiện."},
{id:"21-1",lv:"xd",t:"Không gửi thông báo khởi công đến cơ quan quản lý xây dựng địa phương",c:"k1 Đ21 NĐ 339",b:"tc",k:"f",r:[10,20],bs:"Không",kp:"Buộc gửi thông báo khởi công.",vl:"Không có GPXD thì xử theo k7 Đ25 (Đ21.3)."},
{id:"38-1",lv:"htkt",t:"Vi phạm hành lang an toàn tuyến ống nước thô, ống truyền tải nước sạch, mạng lưới cấp nước, khu vực giếng nước ngầm",c:"k1 Đ38 NĐ 339",b:"tc",k:"f",r:[40,60],bs:"Không",kp:"Buộc khôi phục tình trạng ban đầu.",vl:"Mời đơn vị cấp nước xác định hành lang."},
{id:"38-2",lv:"htkt",t:"Vi phạm bảo vệ an toàn hệ thống công trình cấp nước",c:"k2 Đ38 NĐ 339",b:"tc",k:"f",r:[60,80],bs:"Không",kp:"Buộc khôi phục tình trạng ban đầu.",vl:"Phối hợp đơn vị cấp nước."},
{id:"43-1a",lv:"htkt",t:"Đấu nối thoát nước của công trình vào hệ thống chung sai thỏa thuận đấu nối",c:"điểm a k1 Đ43 NĐ 339",b:"tc",k:"f",r:[60,80],bs:"Không",kp:"Buộc đấu nối hệ thống thoát nước theo quy định.",vl:"Lấy thỏa thuận đấu nối của đơn vị thoát nước để đối chiếu."},
{id:"43-1b",lv:"htkt",t:"Xả nước thải vào hệ thống thoát nước sai quy định, quy chuẩn",c:"điểm b k1 Đ43 NĐ 339",b:"tc",k:"f",r:[60,80],bs:"Không",kp:"BPKHQ chung.",vl:"Lấy mẫu / xác nhận của đơn vị thoát nước."},
{id:"44-2a",lv:"htkt",t:"Xây dựng không tuân thủ cao độ nền đô thị đã được cung cấp",c:"điểm a k2 Đ44 NĐ 339",b:"tc",k:"f",r:[30,40],bs:"Không",kp:"BPKHQ chung.",vl:"Đối chiếu văn bản cung cấp cao độ nền; đo cao độ thực tế."},
{id:"45-1c",lv:"htkt",t:"Khai thác hồ điều hòa vui chơi, nuôi trồng, dịch vụ khi chưa được phép",c:"điểm c k1 Đ45 NĐ 339",b:"tc",k:"f",r:[10,20],bs:"Đình chỉ khai thác hồ điều hòa 03–06 tháng.",kp:"Buộc khôi phục tình trạng ban đầu.",vl:"Lập biên bản, chụp ảnh hiện trạng."},
{id:"50-3a",lv:"htkt",t:"Tự ý chặt hạ, dịch chuyển cây xanh khi chưa được cấp phép",c:"điểm a k3 Đ50 NĐ 339",b:"tc",k:"f",r:[30,50],bs:"Không",kp:"BPKHQ chung.",vl:"Xác định chủng loại, kích thước cây; báo đơn vị quản lý cây xanh."},
{id:"50-3b",lv:"htkt",t:"Xâm hại cây xanh sử dụng công cộng",c:"điểm b k3 Đ50 NĐ 339",b:"tc",k:"f",r:[30,50],bs:"Không",kp:"BPKHQ chung.",vl:"Lập biên bản, chụp ảnh; báo đơn vị quản lý cây xanh."},
{id:"52-2a",lv:"htkt",t:"Đấu nối kỹ thuật, đấu nối không gian công trình ngầm không đảm bảo yêu cầu",c:"điểm a k2 Đ52 NĐ 339",b:"tc",k:"f",r:[40,60],bs:"Không",kp:"Buộc đấu nối đúng quy định.",vl:"Phối hợp đơn vị quản lý công trình ngầm."},
{id:"52-3b",lv:"htkt",t:"Vi phạm hành lang an toàn, phạm vi bảo vệ công trình ngầm",c:"điểm b k3 Đ52 NĐ 339",b:"tc",k:"f",r:[60,80],bs:"Không",kp:"Buộc bảo đảm hành lang an toàn, phạm vi bảo vệ.",vl:"Xác định phạm vi bảo vệ theo hồ sơ công trình."},
{id:"53-3",lv:"htkt",t:"Lắp đặt đường dây, cáp, đường ống vào công trình HTKT sử dụng chung không đúng quy định",c:"k3 Đ53 NĐ 339",b:"tc",k:"f",r:[40,60],bs:"Không",kp:"Buộc lắp đặt theo quy định.",vl:"Xác định chủ sở hữu đường dây, cáp."},
{id:"62-1",lv:"nha",t:"Không đóng kinh phí bảo trì phần sở hữu chung nhà chung cư",c:"k1 Đ62 NĐ 339",b:"cn",k:"f",r:[20,30],bs:"Không",kp:"Buộc đóng đủ kinh phí bảo trì.",vl:"Lấy xác nhận của Ban quản trị."},
{id:"62-2a",lv:"nha",t:"Chiếm dụng diện tích nhà ở trái phép; lấn chiếm không gian, phần sở hữu chung chung cư",c:"điểm a k2 Đ62 NĐ 339",b:"cn",k:"f",r:[60,80],bs:"Không",kp:"Buộc trả lại phần diện tích, trang thiết bị.",vl:"Lập biên bản, đo diện tích chiếm dụng."},
{id:"62-2b",lv:"nha",t:"Thay đổi, làm hư hại kết cấu chịu lực; chia tách căn hộ trái phép",c:"điểm b k2 Đ62 NĐ 339",b:"cn",k:"f",r:[60,80],bs:"Không",kp:"Buộc khôi phục tình trạng ban đầu.",vl:"Có thể cần giám định kết cấu."},
{id:"62-2c",lv:"nha",t:"Dùng diện tích, thiết bị chung chung cư vào việc riêng; dùng sai mục đích phần sở hữu chung",c:"điểm c, d k2 Đ62 NĐ 339",b:"cn",k:"f",r:[60,80],bs:"Không",kp:"Buộc trả lại / sử dụng đúng mục đích.",vl:"Lấy ý kiến Ban quản trị."},
{id:"62-3a",lv:"nha",t:"Cố ý gây thấm dột; sơn, trang trí mặt ngoài sai thiết kế; tự ý đổi công năng phần sở hữu chung",c:"điểm a, b, c k3 Đ62 NĐ 339",b:"cn",k:"f",r:[100,130],bs:"Không",kp:"Buộc khôi phục tình trạng ban đầu.",vl:"Lập biên bản, chuyển hồ sơ nếu vượt thẩm quyền."},
{id:"62-3d",lv:"nha",t:"Dùng căn hộ chung cư không để ở (trừ cho thuê để ở)",c:"điểm d k3 Đ62 NĐ 339",b:"cn",k:"f",r:[100,130],bs:"Không",kp:"Buộc sử dụng căn hộ vào mục đích để ở.",vl:"Xác minh hoạt động thực tế."},
{id:"62-3e",lv:"nha",t:"Dùng nhà ở riêng lẻ kinh doanh vật liệu cháy nổ, dịch vụ gây ô nhiễm, tiếng ồn mà không tuân thủ điều kiện kinh doanh",c:"điểm e k3 Đ62 NĐ 339",b:"cn",k:"f",r:[100,130],bs:"Không",kp:"Buộc tuân thủ điều kiện kinh doanh.",vl:"Phối hợp công an, phòng kinh tế."},
{id:"13-1",lv:"dat",t:"Lấn, chiếm đất do cơ quan, tổ chức Nhà nước quản lý",c:"k1, k6 Đ13 NĐ 123",b:"cn",k:"dt",x2:1,cap13:1,r:[[0.02,6,10],[0.05,10,20],[0.1,20,40],[0.5,40,100],[1,100,200],[2,200,300],[INF,300,400]],bs:"Không",kp:"Buộc khôi phục tình trạng ban đầu (kể cả ranh giới, mốc giới); nộp lại số lợi bất hợp pháp (Đ6).",vl:"Xác định ranh giới, đo diện tích (Đ7), ghi tình trạng ban đầu vào biên bản; tính số lợi bất hợp pháp."},
{id:"13-2",lv:"dat",t:"Lấn, chiếm đất nông nghiệp (không phải đất lúa, rừng)",c:"k2, k6 Đ13 NĐ 123",b:"cn",k:"dt",x2:1,cap13:1,r:[[0.02,6,10],[0.05,10,20],[0.1,20,60],[0.5,60,100],[1,100,200],[2,200,300],[INF,300,400]],bs:"Không",kp:"Buộc khôi phục tình trạng ban đầu; nộp lại số lợi bất hợp pháp.",vl:"Đo diện tích, xác định loại đất theo hồ sơ địa chính."},
{id:"13-3",lv:"dat",t:"Lấn, chiếm đất trồng lúa, đất rừng",c:"k3, k6 Đ13 NĐ 123",b:"cn",k:"dt",x2:1,cap13:1,r:[[0.02,10,20],[0.05,20,40],[0.1,40,60],[0.5,60,100],[1,100,200],[INF,200,400]],bs:"Không",kp:"Buộc khôi phục tình trạng ban đầu; nộp lại số lợi bất hợp pháp.",vl:"Đo diện tích, xác định loại đất."},
{id:"13-4",lv:"dat",t:"Lấn, chiếm đất phi nông nghiệp",c:"k4, k6 Đ13 NĐ 123",b:"cn",k:"dt",x2:1,cap13:1,r:[[0.02,10,20],[0.05,20,60],[0.1,60,100],[0.5,100,200],[1,200,300],[INF,300,400]],bs:"Không",kp:"Buộc khôi phục tình trạng ban đầu (trừ trường hợp đủ điều kiện cấp GCN / Đ139 Luật Đất đai); nộp lại số lợi bất hợp pháp.",vl:"Hành lang an toàn công trình, đất trụ sở → nghị định chuyên ngành (k7). Có công trình xây dựng lấn không gian công cộng → xét thêm k10 Đ25 NĐ 339."},
{id:"10-1",lv:"dat",t:"Chuyển đất nông nghiệp (không lúa, rừng) sang phi nông nghiệp, không phải đất ở",c:"k1, k3 Đ10 NĐ 123",b:"cn",k:"dt",x2:1,r:[[0.05,6,10],[0.1,10,20],[0.5,20,40],[1,40,100],[2,100,200],[INF,200,300]],bs:"Không",kp:"Buộc khôi phục tình trạng ban đầu (trừ k3 Đ139 Luật Đất đai); nộp lại số lợi bất hợp pháp.",vl:"Có công trình trên đất sai mục đích → xử theo NĐ đất đai (Đ1.2 NĐ 339)."},
{id:"10-2",lv:"dat",t:"Chuyển đất nông nghiệp (không lúa, rừng) sang đất ở",c:"k2, k3 Đ10 NĐ 123",b:"cn",k:"dt",x2:1,r:[[0.01,20,40],[0.03,40,60],[0.05,60,100],[0.1,100,200],[INF,200,300]],bs:"Không",kp:"Buộc khôi phục tình trạng ban đầu; nộp lại số lợi bất hợp pháp.",vl:"Xây nhà trên đất nông nghiệp: xử theo NĐ đất đai (Đ1.2 NĐ 339)."},
{id:"8-2",lv:"dat",t:"Chuyển đất trồng lúa sang phi nông nghiệp, không phải đất ở",c:"k2, k4 Đ8 NĐ 123",b:"cn",k:"dt",x2:1,r:[[0.05,6,10],[0.1,10,20],[0.5,20,40],[1,40,100],[2,100,200],[INF,200,300]],bs:"Không",kp:"Buộc khôi phục tình trạng ban đầu; nộp lại số lợi bất hợp pháp.",vl:"Xác định loại đất theo hồ sơ địa chính."},
{id:"8-3",lv:"dat",t:"Chuyển đất trồng lúa sang đất ở",c:"k3, k4 Đ8 NĐ 123",b:"cn",k:"dt",x2:1,r:[[0.01,40,60],[0.03,60,100],[0.05,100,200],[0.1,200,300],[INF,300,400]],bs:"Không",kp:"Buộc khôi phục tình trạng ban đầu; nộp lại số lợi bất hợp pháp.",vl:"Xác định loại đất theo hồ sơ địa chính."},
{id:"12-2",lv:"dat",t:"Chuyển đất phi nông nghiệp không phải đất ở sang đất ở",c:"k2, k5 Đ12 NĐ 123",b:"cn",k:"dt",x2:1,r:[[0.02,20,40],[0.05,40,100],[0.1,100,200],[0.5,200,300],[INF,300,400]],bs:"Không",kp:"Buộc khôi phục tình trạng ban đầu; nộp lại số lợi bất hợp pháp.",vl:"Xác định loại đất trước vi phạm (Đ10 Luật Đất đai)."},
{id:"12-1",lv:"dat",t:"Chuyển giữa các loại đất phi NN (giao không thu tiền → có thu tiền; SXKD → thương mại, dịch vụ)",c:"k1, k4, k5 Đ12 NĐ 123",b:"cn",k:"dt",x2:1,r:[[0.1,20,40],[0.5,40,100],[1,100,200],[2,200,300],[INF,300,400]],bs:"Không",kp:"Buộc khôi phục tình trạng ban đầu; nộp lại số lợi bất hợp pháp.",vl:"Xác định quyết định giao, cho thuê đất."},
{id:"12-3",lv:"dat",t:"Chuyển đất công trình sự nghiệp, công cộng có kinh doanh sang SXKD phi nông nghiệp",c:"k3, k5 Đ12 NĐ 123",b:"cn",k:"dt",x2:1,r:[[0.05,10,20],[0.1,20,60],[0.5,60,100],[1,100,200],[2,200,300],[INF,300,400]],bs:"Không",kp:"Buộc khôi phục tình trạng ban đầu; nộp lại số lợi bất hợp pháp.",vl:"Xác định quyết định giao đất."},
{id:"13-5",lv:"dat",t:"Sử dụng đất đã có quyết định giao, cho thuê nhưng chưa được bàn giao trên thực địa",c:"k5 Đ13 NĐ 123",b:"cn",k:"dt",r:[[0.05,10,30],[0.1,30,50],[0.5,50,100],[1,100,150],[2,150,300],[INF,300,500]],bs:"Không",kp:"Buộc làm thủ tục nhận bàn giao đất trên thực địa; nộp lại số lợi bất hợp pháp.",vl:"Kiểm tra quyết định giao, cho thuê đất và biên bản bàn giao."},
{id:"14-1",lv:"dat",t:"Hủy hoại đất – làm suy giảm chất lượng đất",c:"k1 Đ14 NĐ 123",b:"cn",k:"dt",kt:1,r:[[0.05,2,5],[0.1,5,10],[0.5,10,30],[1,30,50],[INF,50,100]],bs:"Không",kp:"Buộc khôi phục tình trạng ban đầu, trừ trường hợp không khả thi trên thực địa.",vl:"Ô nhiễm đất → nghị định bảo vệ môi trường (k3)."},
{id:"14-2",lv:"dat",t:"Hủy hoại đất – làm biến dạng địa hình (hạ thấp, san lấp đất có mặt nước chuyên dùng…)",c:"k2 Đ14 NĐ 123",b:"cn",k:"dt",kt:1,r:[[0.05,5,10],[0.1,10,20],[0.5,20,50],[1,50,100],[INF,100,200]],bs:"Không",kp:"Buộc khôi phục tình trạng ban đầu, trừ trường hợp không khả thi trên thực địa.",vl:"Đo diện tích, cao độ trước và sau vi phạm."},
{id:"15-1",lv:"dat",t:"Đưa VLXD, vật khác lên thửa đất gây cản trở người khác sử dụng đất",c:"k1 Đ15 NĐ 123",b:"cn",k:"f",r:[1,3],bs:"Không",kp:"Buộc khôi phục tình trạng ban đầu.",vl:"Lập biên bản, yêu cầu dọn ngay."},
{id:"15-2",lv:"dat",t:"Đào bới, xây tường, làm hàng rào gây cản trở người khác sử dụng đất",c:"k2 Đ15 NĐ 123",b:"cn",k:"f",r:[5,10],bs:"Không",kp:"Buộc khôi phục tình trạng ban đầu.",vl:"Xác định ranh giới thửa đất."},
{id:"16-1",lv:"dat",t:"Không đăng ký đất đai lần đầu (điểm a, b, c k1 Đ132 Luật Đất đai)",c:"k1 Đ16 NĐ 123",b:"cn",k:"f",r:[1,2],bs:"Không",kp:"Buộc đăng ký đất đai.",vl:"Hướng dẫn hồ sơ đăng ký."},
{id:"16-2",lv:"dat",t:"Không đăng ký biến động đất đai (điểm a, b, i, k, l, m, q k1 Đ133 Luật Đất đai)",c:"k2 Đ16 NĐ 123 (sửa bởi Đ4 NĐ 281)",b:"cn",k:"f",r:[2,3],bs:"Không",kp:"Buộc đăng ký đất đai.",vl:"Trừ trường hợp nhận QSDĐ làm dự án qua thỏa thuận theo Đ127 Luật Đất đai."},
{id:"26d-1",lv:"dat",t:"Di chuyển, làm sai lệch mốc địa giới đơn vị hành chính",c:"k1 Đ26 NĐ 123",b:"cn",k:"f",r:[2,3],bs:"Không",kp:"Buộc khôi phục mốc địa giới.",vl:"Báo cơ quan quản lý địa giới."},
{id:"26d-2",lv:"dat",t:"Làm hư hỏng mốc địa giới đơn vị hành chính",c:"k2 Đ26 NĐ 123",b:"cn",k:"f",r:[3,5],bs:"Không",kp:"Buộc khôi phục mốc địa giới.",vl:"Báo cơ quan quản lý địa giới."}
];
const slot=document.getElementById("tpSlot");
if(slot){
slot.outerHTML=`<section class="band" id="tinh-phat" aria-label="Tính mức xử phạt"><div class="wrap">
<h3>Tính mức xử phạt</h3>
<p class="hint" style="margin:0 0 14px">Trật tự xây dựng, hạ tầng kỹ thuật, nhà ở, đất đai · NĐ 339/2026, NĐ 123/2024 (sửa bởi NĐ 281/2026)</p>
<div class="grid">
<section class="panel" aria-label="Thông tin vụ việc">
<label for="lv">Lĩnh vực</label><div class="seg" id="lv" role="group"></div>
<label for="hv">Hành vi vi phạm</label><select id="hv"></select>
<div id="fNhom"><label for="nhom">Loại công trình</label><select id="nhom"><option value="0">Nhà ở riêng lẻ</option><option value="1">Nhà riêng lẻ trong khu bảo vệ di tích, di sản / công trình xây dựng khác</option><option value="2">Công trình phải lập Báo cáo kinh tế – kỹ thuật</option><option value="3">Công trình phải lập Báo cáo nghiên cứu khả thi</option></select></div>
<div id="fDt"><label for="dt">Diện tích vi phạm (m²)</label><input id="dt" type="number" inputmode="decimal" min="0" step="0.1" value="120"></div>
<label class="chk" id="fKt"><input type="checkbox" id="kt"> Không khả thi khôi phục tình trạng ban đầu (Đ14.4 – phạt gấp 2)</label>
<label>Đối tượng vi phạm</label><div class="seg" id="dtg" role="group"><button type="button" data-v="cn" aria-pressed="true">Cá nhân / hộ gia đình</button><button type="button" data-v="tc" aria-pressed="false">Tổ chức</button></div>
<label>Tình trạng hành vi</label><div class="seg" id="tt" role="group"><button type="button" data-v="dang" aria-pressed="true">Đang thực hiện</button><button type="button" data-v="xong" aria-pressed="false">Đã kết thúc</button></div>
<div class="row2"><div><label for="nkt" id="lnkt">Ngày kết thúc</label><input id="nkt" type="date"></div><div><label for="nph">Ngày phát hiện / lập biên bản</label><input id="nph" type="date"></div></div>
<p class="hint">Nhà ở riêng lẻ: ngày kết thúc = ngày đưa công trình vào sử dụng.</p>
</section>
<section class="panel res" aria-live="polite">
<div class="stamp" id="stamp"></div>
<h2 id="rTen"></h2><div class="big" id="rKhung"></div><p class="mid" id="rTb"></p>
<dl><dt>Căn cứ</dt><dd id="rCc"></dd><dt>Quy đổi</dt><dd id="rQd"></dd><dt>Thẩm quyền</dt><dd id="rTq"></dd><dt>Thời hiệu</dt><dd id="rTh"></dd><dt>Hình thức bổ sung</dt><dd id="rBs"></dd><dt>Biện pháp khắc phục</dt><dd id="rKp"></dd><dt>Việc cần làm</dt><dd id="rVl"></dd></dl>
<div class="warn" id="rWarn"></div>
<div class="actions"><button class="btn" id="copy" type="button">Sao chép tóm tắt đề xuất</button><button class="btn ghost" id="toMap" type="button">Ghi vụ này lên bản đồ</button><button class="btn ghost" id="reset" type="button">Nhập vụ mới</button></div>
<p class="hint" id="copyMsg" role="status"></p>
</section></div>
<h3 style="margin-top:28px">Bảng tra hành vi</h3>
<p class="hint" style="margin:0">Bấm một dòng để đưa lên phần tính. Mức hiển thị là mức gốc ghi trong nghị định.</p>
<div class="tools"><input id="q" type="search" placeholder="Tìm: cơi nới, cây xanh, lấn chiếm, đất ở…" aria-label="Tìm hành vi"><select id="qlv" aria-label="Lọc lĩnh vực"><option value="">Tất cả lĩnh vực</option></select></div>
<div class="scroll"><table class="stack"><thead><tr><th>Hành vi</th><th>Căn cứ</th><th>Lĩnh vực</th><th>Mức gốc</th><th>Mức gốc của</th></tr></thead><tbody id="tb"></tbody></table></div>
<p class="hint">Kết quả để tham khảo khi lập hồ sơ – đối chiếu văn bản gốc trước khi ký biên bản, quyết định. Chưa gồm vỉa hè, lòng đường, vệ sinh môi trường, quảng cáo. Mức đề xuất = mức trung bình của khung, chưa tính tình tiết giảm nhẹ, tăng nặng.</p>
</div></section>`;
const $=s=>document.querySelector(s);
const NHOM=["Nhà ở riêng lẻ","Nhà riêng lẻ khu di tích / công trình khác","Công trình BC KT-KT","Công trình BC NCKT"];
const S={lv:"xd",hv:"25-7",nhom:"0",dt:"120",kt:false,dtg:"cn",tt:"dang",nkt:"",nph:""};
try{Object.assign(S,JSON.parse(localStorage.getItem("qtp")||"{}"))}catch(e){}
const esc=v=>String(v).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const tr=n=>{const v=Math.round(n*1000)/1000;return (v>=1000?(v/1000).toLocaleString("vi-VN")+" tỷ":v.toLocaleString("vi-VN")+" tr")};
const fmtD=d=>d.toLocaleDateString("vi-VN");
const iso=d=>{return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0")};
$("#lv").innerHTML=Object.entries(LV).map(([k,v])=>`<button type="button" data-v="${k}">${v}</button>`).join("");
$("#qlv").innerHTML+=Object.entries(LV).map(([k,v])=>`<option value="${k}">${v}</option>`).join("");
function fillHv(){const list=H.filter(h=>h.lv===S.lv);if(!list.some(h=>h.id===S.hv))S.hv=list[0].id;$("#hv").innerHTML=list.map(h=>`<option value="${h.id}">${esc(h.t)} – ${esc(h.c)}</option>`).join("");$("#hv").value=S.hv}
function seg(id,val){for(const b of document.querySelectorAll(id+" button"))b.setAttribute("aria-pressed",b.dataset.v===val)}
function range(h){let lo,hi,note="";
  if(h.k==="nhom"){[lo,hi]=h.r[+S.nhom]}else if(h.k==="f"){[lo,hi]=h.r}
  else{const ha=(parseFloat(S.dt)||0)/10000;const b=h.r.find(x=>ha<x[0]);lo=b[1];hi=b[2];const i=h.r.indexOf(b),prev=i?h.r[i-1][0]:0;
    note=`Bậc diện tích: ${prev?"từ "+(prev*10000).toLocaleString("vi-VN")+" m²":"dưới"} ${b[0]<INF?(prev?"đến dưới ":"")+(b[0]*10000).toLocaleString("vi-VN")+" m²":"trở lên"}${h.x2?" (đã nhân 2 cho địa bàn phường)":""}.`;
    if(h.kt&&S.kt){lo*=2;hi*=2;note+=" Không khả thi khôi phục: x2.";}}
  let qd;
  if(h.b==="tc"&&S.dtg==="cn"){lo/=2;hi/=2;qd="Mức trong nghị định là của tổ chức → cá nhân bằng 1/2 (Đ5.4 NĐ 339)."}
  else if(h.b==="cn"&&S.dtg==="tc"){lo*=2;hi*=2;qd=h.lv==="dat"?"Mức trong nghị định là của cá nhân → tổ chức gấp 2 (Đ5.2 NĐ 123).":"Mức tại khoản này là của cá nhân (Đ5.4.b NĐ 339) → tổ chức gấp 2."}
  else qd=h.b==="tc"?"Mức trong nghị định là của tổ chức – giữ nguyên.":"Mức trong nghị định là của cá nhân – giữ nguyên.";
  const capMax=(h.cap13||(h.kt&&S.kt))?(S.dtg==="cn"?500:1000):INF;if(hi>capMax){hi=capMax;lo=Math.min(lo,capMax);qd+=` Áp trần ${tr(capMax)}.`}
  return {lo,hi,qd,note}}
function thoiHieu(h){const y=TH[h.lv];const nph=S.nph?new Date(S.nph):TODAY;
  if(S.tt==="dang")return {txt:`${y} năm; hành vi đang thực hiện → tính từ ngày phát hiện${S.nph?" ("+fmtD(nph)+")":""}. Còn thời hiệu.`,het:false};
  if(!S.nkt)return {txt:`${y} năm từ ngày chấm dứt hành vi – nhập ngày kết thúc để kiểm tra.`,het:false};
  const end=new Date(S.nkt),lim=new Date(end);lim.setFullYear(lim.getFullYear()+y);const het=nph>lim;
  return {txt:`${y} năm từ ${fmtD(end)} → đến ${fmtD(lim)}. ${het?"ĐÃ HẾT thời hiệu tại ngày phát hiện: không xử phạt, vẫn xem xét áp dụng BPKHQ.":"Còn thời hiệu."}`,het}}
function warns(h){const w=[];
  if(S.tt==="xong"&&S.nkt){const e=new Date(S.nkt);if(h.lv!=="dat"&&e<new Date("2026-08-26"))w.push("Hành vi kết thúc trước 26/8/2026 → áp dụng NĐ 16/2022 (Đ89.1 NĐ 339), không dùng mức trên.");}
  if(h.lv==="dat"&&S.nph&&new Date(S.nph)<new Date("2026-08-31"))w.push("Biên bản lập trước 31/8/2026 → áp dụng mức tại thời điểm lập biên bản; NĐ 281 nhẹ hơn thì áp dụng NĐ 281 (Đ11 NĐ 281).");
  if(h.k==="nhom"&&S.tt==="xong"&&["25-4","25-6","25-7","25-8"].includes(h.id))w.push("Đã kết thúc: không áp dụng Đ85, BPKHQ là buộc phá dỡ phần vi phạm.");
  return w}
function render(){const h=H.find(x=>x.id===S.hv);
  $("#fNhom").hidden=h.k!=="nhom";$("#fDt").hidden=h.k!=="dt";$("#fKt").hidden=!h.kt;
  $("#lnkt").textContent=h.lv==="xd"?"Ngày kết thúc / đưa vào sử dụng":"Ngày kết thúc";$("#nkt").disabled=S.tt==="dang";
  const R=range(h),th=thoiHieu(h);const cap=CAP[h.lv],c=cap[S.dtg],tp=cap["tp"+S.dtg];const phuong=R.hi<=c;const ai=S.dtg==="cn"?"cá nhân":"tổ chức";
  $("#rTen").textContent=h.t;$("#rKhung").innerHTML=`${tr(R.lo)} – ${tr(R.hi)} <small>${ai}</small>`;
  $("#rTb").innerHTML=th.het?"Hết thời hiệu – <b>không xử phạt tiền</b>":`Mức đề xuất (trung bình khung): <b>${tr((R.lo+R.hi)/2)}</b>`;
  $("#rCc").textContent=h.c+(h.k==="nhom"?" – điểm "+["a","b","c","d"][+S.nhom]+" ("+NHOM[+S.nhom]+")":"");
  $("#rQd").textContent=R.qd+(R.note?" "+R.note:"");
  $("#rTq").textContent=phuong?`Chủ tịch UBND phường (đến ${tr(c)} với ${ai}; mức tối đa khung ${tr(R.hi)}).`:`Vượt thẩm quyền phường (${tr(c)} với ${ai}) → lập biên bản, chuyển hồ sơ Chủ tịch UBND TP${R.hi>tp?" – mức tối đa khung vượt cả "+tr(tp)+", kiểm tra lại":""}.`;
  $("#rTh").textContent=th.txt;$("#rBs").textContent=h.bs;$("#rKp").textContent=h.kp;$("#rVl").textContent=h.vl;
  $("#rWarn").innerHTML=warns(h).map(esc).join("<br>");
  const st=$("#stamp");st.className="stamp"+(phuong?" ok":"");st.textContent=th.het?"Hết thời hiệu xử phạt":(phuong?"Thẩm quyền: Chủ tịch UBND phường":"Vượt thẩm quyền phường – chuyển Chủ tịch UBND TP");
  try{localStorage.setItem("qtp",JSON.stringify(S))}catch(e){}}
function sync(){seg("#lv",S.lv);seg("#dtg",S.dtg);seg("#tt",S.tt);fillHv();$("#nhom").value=S.nhom;$("#dt").value=S.dt;$("#kt").checked=S.kt;$("#nkt").value=S.nkt;$("#nph").value=S.nph;render()}
$("#lv").addEventListener("click",e=>{const b=e.target.closest("button");if(!b)return;S.lv=b.dataset.v;sync()});
$("#dtg").addEventListener("click",e=>{const b=e.target.closest("button");if(!b)return;S.dtg=b.dataset.v;sync()});
$("#tt").addEventListener("click",e=>{const b=e.target.closest("button");if(!b)return;S.tt=b.dataset.v;sync()});
$("#hv").addEventListener("change",e=>{S.hv=e.target.value;render()});
$("#nhom").addEventListener("change",e=>{S.nhom=e.target.value;render()});
$("#dt").addEventListener("input",e=>{S.dt=e.target.value;render()});
$("#kt").addEventListener("change",e=>{S.kt=e.target.checked;render()});
$("#nkt").addEventListener("change",e=>{S.nkt=e.target.value;render()});
$("#nph").addEventListener("change",e=>{S.nph=e.target.value;render()});
$("#reset").addEventListener("click",()=>{Object.assign(S,{dt:"",kt:false,tt:"dang",nkt:"",nph:iso(TODAY)});sync();$("#hv").focus()});
$("#copy").addEventListener("click",async()=>{const g=id=>$(id).textContent;
  const txt=`ĐỀ XUẤT XỬ LÝ VI PHẠM\n- Hành vi: ${g("#rTen")}\n- Căn cứ: ${g("#rCc")}\n- Khung phạt: ${g("#rKhung")}\n- ${g("#rTb")}\n- Quy đổi: ${g("#rQd")}\n- Thẩm quyền: ${g("#rTq")}\n- Thời hiệu: ${g("#rTh")}\n- Hình thức bổ sung: ${g("#rBs")}\n- Biện pháp khắc phục: ${g("#rKp")}\n- Việc cần làm: ${g("#rVl")}${g("#rWarn")?"\n- Lưu ý: "+$("#rWarn").innerText:""}\n(Đối chiếu văn bản gốc trước khi ký.)`;
  try{await navigator.clipboard.writeText(txt);$("#copyMsg").textContent="Đã sao chép – dán vào phiếu đề xuất hoặc Zalo."}catch(e){$("#copyMsg").textContent="Trình duyệt chặn sao chép – bôi đen phần kết quả để chép tay."}});
function table(){const q=$("#q").value.trim().toLowerCase(),f=$("#qlv").value;const show=H.filter(h=>(!f||h.lv===f)&&(!q||(h.t+" "+h.c).toLowerCase().includes(q)));
  const base=h=>h.k==="nhom"?`${tr(h.r[0][0])} – ${tr(h.r[3][1])}`:h.k==="f"?`${tr(h.r[0])} – ${tr(h.r[1])}`:`${tr(h.r[0][1])} – ${tr(h.r[h.r.length-1][2])}`;
  $("#tb").innerHTML=show.length?show.map(h=>`<tr data-id="${h.id}" tabindex="0"><td>${esc(h.t)}</td><td>${esc(h.c)}</td><td><span class="tag">${LV[h.lv]}</span></td><td class="n">${base(h)}</td><td>${h.b==="tc"?"Tổ chức":"Cá nhân"}${h.x2?" (phường)":""}</td></tr>`).join(""):`<tr><td colspan="5">Không có hành vi khớp “${esc(q)}”. Vỉa hè, lòng đường, môi trường, quảng cáo chưa có trong bộ này.</td></tr>`}
function pick(id){const h=H.find(x=>x.id===id);if(!h)return;S.lv=h.lv;S.hv=id;sync();$("#tinh-phat").scrollIntoView({behavior:"smooth"})}
$("#tb").addEventListener("click",e=>{const r=e.target.closest("tr[data-id]");if(r)pick(r.dataset.id)});
$("#tb").addEventListener("keydown",e=>{const r=e.target.closest("tr[data-id]");if(r&&e.key==="Enter")pick(r.dataset.id)});
$("#q").addEventListener("input",table);$("#qlv").addEventListener("change",table);
if(!S.nph)S.nph=iso(TODAY);
sync();table();
window.QTP={H,S,LV,pick};
}
}
