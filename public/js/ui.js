export const $ = (id) => document.getElementById(id);

export const formatCurrency = (value) => `${value.toFixed(2)} €`;

export const ui = {
    // Pagos empleados
    employeePaymentsView: $("employeePaymentsView"),
    employeePaymentsList: $("employeePaymentsList"),
    employeePaymentYearSelect: $("employeePaymentYearSelect"),
    employeePaymentMonthSelect: $("employeePaymentMonthSelect"),
    employeePaymentNameFilter: $("employeePaymentNameFilter"),
    employeePaymentAddBtn: $("employeePaymentAddBtn"),
    employeePaymentModal: $("employeePaymentModal"),
    employeePaymentModalClose: $("employeePaymentModalClose"),
    employeePaymentForm: $("employeePaymentForm"),
    employeePaymentName: $("employeePaymentName"),
    employeePaymentAmount: $("employeePaymentAmount"),
    employeePaymentMethod: $("employeePaymentMethod"),
    employeePaymentDate: $("employeePaymentDate"),
  userBadge: $("userBadge"),
  userAvatar: $("userAvatar"),
  logoutBtn: $("logoutBtn"),
  loginForm: $("loginForm"),
  loginEmail: $("loginEmail"),
  loginPassword: $("loginPassword"),
  googleLoginBtn: $("googleLoginBtn"),
  nestSignupForm: $("nestSignupForm"),
  nestSignupEmail: $("nestSignupEmail"),
  nestSignupPassword: $("nestSignupPassword"),
  nestSignupStatus: $("nestSignupStatus"),
  pendingAccessView: $("pendingAccessView"),
  pendingAccessMessage: $("pendingAccessMessage"),
  pendingAccessLogout: $("pendingAccessLogout"),
  monthlySummaryBody: $("monthlySummaryBody"),
  monthlyYearSelect: $("monthlyYearSelect"),
  monthlyDetailView: $("monthlyDetailView"),
  monthlyDetailTitle: $("monthlyDetailTitle"),
  monthlyDetailClose: $("monthlyDetailClose"),
  monthlyIncomeBody: $("monthlyIncomeBody"),
  monthlyExpenseBody: $("monthlyExpenseBody"),
  monthlyDetailIncomeTotal: $("monthlyDetailIncomeTotal"),
  monthlyDetailExpenseTotal: $("monthlyDetailExpenseTotal"),
  monthlyIncomeTableTotal: $("monthlyIncomeTableTotal"),
  monthlyExpenseTableTotal: $("monthlyExpenseTableTotal"),
  monthlyDetailBalance: $("monthlyDetailBalance"),
  paymentModalOpen: $("paymentModalOpen"),
  paymentModal: $("paymentModal"),
  paymentModalClose: $("paymentModalClose"),
  paymentForm: $("paymentForm"),
  paymentConcept: $("paymentConcept"),
  paymentDate: $("paymentDate"),
  paymentAmount: $("paymentAmount"),
  paymentMonthSelect: $("paymentMonthSelect"),
  paymentMonthTitle: $("paymentMonthTitle"),
  paymentList: $("paymentList"),
  paymentMonthTotal: $("paymentMonthTotal"),
  paymentEditModal: $("paymentEditModal"),
  paymentEditClose: $("paymentEditClose"),
  paymentEditForm: $("paymentEditForm"),
  paymentEditId: $("paymentEditId"),
  paymentEditConcept: $("paymentEditConcept"),
  paymentEditDate: $("paymentEditDate"),
  paymentEditAmount: $("paymentEditAmount"),
  paymentDeleteModal: $("paymentDeleteModal"),
  paymentDeleteId: $("paymentDeleteId"),
  paymentDeleteInfo: $("paymentDeleteInfo"),
  paymentDeleteConfirm: $("paymentDeleteConfirm"),
  paymentDeleteCancel: $("paymentDeleteCancel"),
  expenseModalOpen: $("expenseModalOpen"),
  expenseModal: $("expenseModal"),
  expenseModalClose: $("expenseModalClose"),
  expenseForm: $("expenseForm"),
  expenseConcept: $("expenseConcept"),
  expenseDate: $("expenseDate"),
  expenseAmount: $("expenseAmount"),
  expenseMonthSelect: $("expenseMonthSelect"),
  expenseMonthTitle: $("expenseMonthTitle"),
  expenseMonthTotal: $("expenseMonthTotal"),
  expenseList: $("expenseList"),
  processInvoicesBtn: $("processInvoicesBtn"),
  processInvoicesModal: $("processInvoicesModal"),
  processInvoicesModalClose: $("processInvoicesModalClose"),
  processInvoicesFolderLabel: $("processInvoicesFolderLabel"),
  processInvoicesSelectAll: $("processInvoicesSelectAll"),
  processInvoicesSelectNone: $("processInvoicesSelectNone"),
  processInvoicesFileList: $("processInvoicesFileList"),
  processInvoicesStatus: $("processInvoicesStatus"),
  processInvoicesConfirm: $("processInvoicesConfirm"),
  processInvoicesCancel: $("processInvoicesCancel"),
  expenseCsvModal: $("expenseCsvModal"),
  expenseCsvOpen: $("expenseCsvOpen"),
  expenseCsvClose: $("expenseCsvClose"),
  expenseCsvForm: $("expenseCsvForm"),
  expenseCsvFile: $("expenseCsvFile"),
  expenseCsvStatus: $("expenseCsvStatus"),
  downloadExpenseTemplate: $("downloadExpenseTemplate"),
  expenseTemplateDownload: $("expenseTemplateDownload"),
  expenseEditModal: $("expenseEditModal"),
  expenseEditClose: $("expenseEditClose"),
  expenseEditForm: $("expenseEditForm"),
  expenseEditId: $("expenseEditId"),
  expenseEditConcept: $("expenseEditConcept"),
  expenseEditDate: $("expenseEditDate"),
  expenseEditAmount: $("expenseEditAmount"),
  expenseDeleteModal: $("expenseDeleteModal"),
  expenseDeleteId: $("expenseDeleteId"),
  expenseDeleteInfo: $("expenseDeleteInfo"),
  expenseDeleteConfirm: $("expenseDeleteConfirm"),
  expenseDeleteCancel: $("expenseDeleteCancel"),
  // Orders
  ordersView: $("ordersView"),
  orderMonthSelect: $("orderMonthSelect"),
  orderAddBtn: $("orderAddBtn"),
  orderList: $("orderList"),
  orderModal: $("orderModal"),
  orderModalClose: $("orderModalClose"),
  orderForm: $("orderForm"),
  orderDate: $("orderDate"),
  orderSupplier: $("orderSupplier"),
  orderSupplierOther: $("orderSupplierOther"),
  orderSupplierOtherLabel: $("orderSupplierOtherLabel"),
  orderPrice: $("orderPrice"),
  orderDocument: $("orderDocument"),
  orderEditModal: $("orderEditModal"),
  orderEditClose: $("orderEditClose"),
  orderEditForm: $("orderEditForm"),
  orderEditId: $("orderEditId"),
  orderEditDate: $("orderEditDate"),
  orderEditSupplier: $("orderEditSupplier"),
  orderEditSupplierOther: $("orderEditSupplierOther"),
  orderEditSupplierOtherLabel: $("orderEditSupplierOtherLabel"),
  orderEditPrice: $("orderEditPrice"),
  orderEditDocument: $("orderEditDocument"),
  orderDeleteModal: $("orderDeleteModal"),
  orderDeleteId: $("orderDeleteId"),
  orderDeleteInfo: $("orderDeleteInfo"),
  orderDeleteConfirm: $("orderDeleteConfirm"),
  orderDeleteCancel: $("orderDeleteCancel"),
  checkinUserName: $("checkinUserName"),
  checkinEditProfileBtn: $("checkinEditProfileBtn"),
  checkinProfileEdit: $("checkinProfileEdit"),
  checkinProfileForm: $("checkinProfileForm"),
  checkinProfileFirstName: $("checkinProfileFirstName"),
  checkinProfileLastName: $("checkinProfileLastName"),
  checkinProfileCancel: $("checkinProfileCancel"),
  checkinDateTime: $("checkinDateTime"),
  checkinStatus: $("checkinStatus"),
  checkinTimer: $("checkinTimer"),
  checkinInTime: $("checkinInTime"),
  checkinClosedStatus: $("checkinClosedStatus"),
  checkinClosedInTime: $("checkinClosedInTime"),
  checkinClosedOutTime: $("checkinClosedOutTime"),
  checkinClosedDuration: $("checkinClosedDuration"),
  checkinOpenBtn: $("checkinOpenBtn"),
  checkinCloseBtn: $("checkinCloseBtn"),
  checkinList: $("checkinList"),
  checkinAdminSection: $("checkinAdminSection"),
  checkinAdminMonthSelect: $("checkinAdminMonthSelect"),
  checkinAdminTotalHours: $("checkinAdminTotalHours"),
  checkinAdminTotalCount: $("checkinAdminTotalCount"),
  checkinAdminList: $("checkinAdminList"),
  checkinAdminSummaryList: $("checkinAdminSummaryList"),
  checkinDownloadBtn: $("checkinDownloadBtn"),
  checkinDownloadModal: $("checkinDownloadModal"),
  checkinDownloadClose: $("checkinDownloadClose"),
  checkinDownloadType: $("checkinDownloadType"),
  checkinDownloadMonthly: $("checkinDownloadMonthly"),
  checkinDownloadYearly: $("checkinDownloadYearly"),
  checkinDownloadMonth: $("checkinDownloadMonth"),
  checkinDownloadYear: $("checkinDownloadYear"),
  checkinDownloadWorker: $("checkinDownloadWorker"),
  checkinDownloadFormat: $("checkinDownloadFormat"),
  checkinDownloadConfirm: $("checkinDownloadConfirm"),
  // Checkin edit modal
  checkinEditModal: $("checkinEditModal"),
  checkinEditClose: $("checkinEditClose"),
  checkinEditForm: $("checkinEditForm"),
  checkinEditId: $("checkinEditId"),
  checkinEditWorker: $("checkinEditWorker"),
  checkinEditOriginalDate: $("checkinEditOriginalDate"),
  checkinEditIn: $("checkinEditIn"),
  checkinEditOut: $("checkinEditOut"),
  checkinEditReason: $("checkinEditReason"),
  checkinEditCancelBtn: $("checkinEditCancelBtn"),
  // Checkin history modal
  checkinHistoryModal: $("checkinHistoryModal"),
  checkinHistoryClose: $("checkinHistoryClose"),
  checkinHistoryWorker: $("checkinHistoryWorker"),
  checkinHistoryOriginal: $("checkinHistoryOriginal"),
  checkinHistoryCurrent: $("checkinHistoryCurrent"),
  checkinHistoryOut: $("checkinHistoryOut"),
  checkinHistoryDevice: $("checkinHistoryDevice"),
  checkinHistoryList: $("checkinHistoryList"),
  checkinHistoryEmpty: $("checkinHistoryEmpty"),
  // Vacaciones
  vacationAddBtn: $("vacationAddBtn"),
  vacationMonth: $("vacationMonth"),
  vacationMonthPrev: $("vacationMonthPrev"),
  vacationMonthNext: $("vacationMonthNext"),
  vacationWorkerSelect: $("vacationWorkerSelect"),
  vacationCalendar: $("vacationCalendar"),
  vacationLegend: $("vacationLegend"),
  vacationSummary: $("vacationSummary"),
  vacationTotalDays: $("vacationTotalDays"),
  vacationTotalPeriods: $("vacationTotalPeriods"),
  vacationCurrentYear: $("vacationCurrentYear"),
  vacationList: $("vacationList"),
  vacationModal: $("vacationModal"),
  vacationModalClose: $("vacationModalClose"),
  vacationForm: $("vacationForm"),
  vacationStart: $("vacationStart"),
  vacationEnd: $("vacationEnd"),
  vacationReason: $("vacationReason"),
  vacationDisplayName: $("vacationDisplayName"),
  vacationCancelBtn: $("vacationCancelBtn"),
  vacationEditModal: $("vacationEditModal"),
  vacationEditModalClose: $("vacationEditModalClose"),
  vacationEditForm: $("vacationEditForm"),
  vacationEditId: $("vacationEditId"),
  vacationEditUserId: $("vacationEditUserId"),
  vacationEditStart: $("vacationEditStart"),
  vacationEditEnd: $("vacationEditEnd"),
  vacationEditReason: $("vacationEditReason"),
  vacationEditDisplayName: $("vacationEditDisplayName"),
  vacationEditCancelBtn: $("vacationEditCancelBtn"),
  trainingForm: $("trainingForm"),
  trainingTitle: $("trainingTitle"),
  trainingDate: $("trainingDate"),
  trainingCoach: $("trainingCoach"),
  trainingList: $("trainingList"),
  athleteForm: $("athleteForm"),
  athleteName: $("athleteName"),
  athleteNameList: $("athleteNameList"),
  athletePaymentMonth: $("athletePaymentMonth"),
  athleteTariff: $("athleteTariff"),
  athletePrice: $("athletePrice"),
  athleteDiscount: $("athleteDiscount"),
  athleteDiscountReason: $("athleteDiscountReason"),
  athleteFinalPrice: $("athleteFinalPrice"),
  athletePaid: $("athletePaid"),
  athletePaymentMethod: $("athletePaymentMethod"),
  athleteModal: $("athleteModal"),
  athleteModalOpen: $("athleteModalOpen"),
  athleteModalClose: $("athleteModalClose"),
  athleteMonthSelect: $("athleteMonthSelect"),
  athleteListMonthSelect: $("athleteListMonthSelect"),
  athleteSummaryMonthLabel: $("athleteSummaryMonthLabel"),
  athleteSummaryActive: $("athleteSummaryActive"),
  athleteSummaryNew: $("athleteSummaryNew"),
  athleteSummaryTotal: $("athleteSummaryTotal"),
  athleteSearch: $("athleteSearch"),
  athleteMoreFiltersBtn: $("athleteMoreFiltersBtn"),
  athleteMoreFiltersPanel: $("athleteMoreFiltersPanel"),
  athleteSearchList: $("athleteSearchList"),
  athleteTariffFilter: $("athleteTariffFilter"),
  athletePaidFilter: $("athletePaidFilter"),
  athleteSaveAllBtn: $("athleteSaveAllBtn"),
  athleteExcelBtn: $("athleteExcelBtn"),
  athleteList: $("athleteList"),
  athleteListCount: $("athleteListCount"),
  
  // Clases Sueltas
  singleClassesView: $("singleClassesView"),
  singleClassesForm: $("singleClassesForm"),
  singleClassesName: $("singleClassesName"),
  singleClassesNameList: $("singleClassesNameList"),
  singleClassesPaymentMonth: $("singleClassesPaymentMonth"),
  singleClassesTariff: $("singleClassesTariff"),
  singleClassesQuantity: $("singleClassesQuantity"),
  singleClassesPrice: $("singleClassesPrice"),
  singleClassesDiscount: $("singleClassesDiscount"),
  singleClassesDiscountReason: $("singleClassesDiscountReason"),
  singleClassesFinalPrice: $("singleClassesFinalPrice"),
  singleClassesPaid: $("singleClassesPaid"),
  singleClassesPaymentMethod: $("singleClassesPaymentMethod"),
  singleClassesModal: $("singleClassesModal"),
  singleClassesModalOpen: $("singleClassesModalOpen"),
  singleClassesModalClose: $("singleClassesModalClose"),
  singleClassesCsvModal: $("singleClassesCsvModal"),
  singleClassesCsvOpen: $("singleClassesCsvOpen"),
  singleClassesCsvClose: $("singleClassesCsvClose"),
  singleClassesCsvForm: $("singleClassesCsvForm"),
  singleClassesCsvFile: $("singleClassesCsvFile"),
  singleClassesCsvMonth: $("singleClassesCsvMonth"),
  singleClassesCsvStatus: $("singleClassesCsvStatus"),
  downloadSingleClassesTemplate: $("downloadSingleClassesTemplate"),
  singleClassesMonthSelect: $("singleClassesMonthSelect"),
  singleClassesListMonthSelect: $("singleClassesListMonthSelect"),
  singleClassesSummaryMonthLabel: $("singleClassesSummaryMonthLabel"),
  singleClassesSummaryActive: $("singleClassesSummaryActive"),
  singleClassesSummaryNew: $("singleClassesSummaryNew"),
  singleClassesSummaryTotal: $("singleClassesSummaryTotal"),
  singleClassesSearch: $("singleClassesSearch"),
  singleClassesSearchList: $("singleClassesSearchList"),
  singleClassesPaidFilter: $("singleClassesPaidFilter"),
  singleClassesSaveAllBtn: $("singleClassesSaveAllBtn"),
  singleClassesList: $("singleClassesList"),
  singleClassesListCount: $("singleClassesListCount"),
  
  // Pilates
  pilatesView: $("pilatesView"),
  pilatesForm: $("pilatesForm"),
  pilatesName: $("pilatesName"),
  pilatesEmail: $("pilatesEmail"),
  pilatesEditModal: $("pilatesEditModal"),
  pilatesEditModalClose: $("pilatesEditModalClose"),
  pilatesEditCancel: $("pilatesEditCancel"),
  pilatesEditForm: $("pilatesEditForm"),
  pilatesEditAthleteId: $("pilatesEditAthleteId"),
  pilatesEditName: $("pilatesEditName"),
  pilatesEditEmail: $("pilatesEditEmail"),
  pilatesEditFamilyPilates: $("pilatesEditFamilyPilates"),
  pilatesEditFamilyBarre: $("pilatesEditFamilyBarre"),
  pilatesNameList: $("pilatesNameList"),
  pilatesPaymentMonth: $("pilatesPaymentMonth"),
  pilatesTariff: $("pilatesTariff"),
  pilatesPrice: $("pilatesPrice"),
  pilatesDiscount: $("pilatesDiscount"),
  pilatesDiscountReason: $("pilatesDiscountReason"),
  pilatesFinalPrice: $("pilatesFinalPrice"),
  pilatesPaid: $("pilatesPaid"),
  pilatesPaymentMethod: $("pilatesPaymentMethod"),
  pilatesModal: $("pilatesModal"),
  pilatesModalOpen: $("pilatesModalOpen"),
  pilatesModalClose: $("pilatesModalClose"),
  pilatesCsvModal: $("pilatesCsvModal"),
  pilatesCsvOpen: $("pilatesCsvOpen"),
  pilatesCsvClose: $("pilatesCsvClose"),
  pilatesCsvForm: $("pilatesCsvForm"),
  pilatesCsvFile: $("pilatesCsvFile"),
  pilatesCsvMonth: $("pilatesCsvMonth"),
  pilatesCsvStatus: $("pilatesCsvStatus"),
  downloadPilatesTemplate: $("downloadPilatesTemplate"),
  pilatesMonthSelect: $("pilatesMonthSelect"),
  pilatesListMonthSelect: $("pilatesListMonthSelect"),
  pilatesSummaryMonthLabel: $("pilatesSummaryMonthLabel"),
  pilatesSummaryActive: $("pilatesSummaryActive"),
  pilatesSummaryNew: $("pilatesSummaryNew"),
  pilatesSummaryTotal: $("pilatesSummaryTotal"),
  pilatesSearch: $("pilatesSearch"),
  pilatesSearchList: $("pilatesSearchList"),
  pilatesPaidFilter: $("pilatesPaidFilter"),
  pilatesNameSortHeader: $("pilatesNameSortHeader"),
  pilatesSaveAllBtn: $("pilatesSaveAllBtn"),
  pilatesList: $("pilatesList"),
  pilatesListCount: $("pilatesListCount"),
  nestCalendarOpen: $("nestCalendarOpen"),
  nestCalendarView: $("nestCalendarView"),
  nestCalendarTitle: $("nestCalendarTitle"),
  nestCalendar: $("nestCalendar"),
  nestCalendarBack: $("nestCalendarBack"),
  nestCalendarToday: $("nestCalendarToday"),
  nestCalendarAddClass: $("nestCalendarAddClass"),
  nestCalendarAddClassModal: $("nestCalendarAddClassModal"),
  nestCalendarAddClassTitle: $("nestCalendarAddClassTitle"),
  nestCalendarAddClassClose: $("nestCalendarAddClassClose"),
  nestCalendarAddClassForm: $("nestCalendarAddClassForm"),
  nestCalendarClassDay: $("nestCalendarClassDay"),
  nestCalendarClassTime: $("nestCalendarClassTime"),
  nestCalendarAddClassSubmit: $("nestCalendarAddClassSubmit"),
  nestCalendarModal: $("nestCalendarModal"),
  nestCalendarClose: $("nestCalendarClose"),
  nestCalendarSelectedDate: $("nestCalendarSelectedDate"),
  nestCalendarSelectedSlot: $("nestCalendarSelectedSlot"),
  nestCalendarAthlete: $("nestCalendarAthlete"),
  nestCalendarAddAthlete: $("nestCalendarAddAthlete"),
  nestCalendarHelp: $("nestCalendarHelp"),
  nestCalendarAttendees: $("nestCalendarAttendees"),
  
  // Clases y turnos
  classesView: $("classesView"),
  bulkAssignBtn: $("bulkAssignBtn"),
  importClassesBtn: $("importClassesBtn"),
  addTeacherBtn: $("addTeacherBtn"),
  weekSelect: $("weekSelect"),
  prevWeekBtn: $("prevWeekBtn"),
  nextWeekBtn: $("nextWeekBtn"),
  currentWeekBtn: $("currentWeekBtn"),
  scheduleTableBody: $("scheduleTableBody"),
  teacherSearch: $("teacherSearch"),
  teacherStatusFilter: $("teacherStatusFilter"),
  teacherList: $("teacherList"),
  
  // Resumen mensual de clases
  monthlySummaryMonth: $("monthlySummaryMonth"),
  monthlySummaryTableBody: $("monthlySummaryTableBody"),
  
  // Modales de clases
  teacherModal: $("teacherModal"),
  teacherModalTitle: $("teacherModalTitle"),
  teacherModalClose: $("teacherModalClose"),
  teacherForm: $("teacherForm"),
  teacherId: $("teacherId"),
  teacherName: $("teacherName"),
  teacherEmail: $("teacherEmail"),
  teacherPhone: $("teacherPhone"),
  teacherSpecialties: $("teacherSpecialties"),
  teacherStatus: $("teacherStatus"),
  cancelTeacher: $("cancelTeacher"),
  teacherNestPilates: $("teacherNestPilates"),
  teacherNestBarre: $("teacherNestBarre"),

  classAssignmentModal: $("classAssignmentModal"),
  assignmentModalTitle: $("assignmentModalTitle"),
  assignmentModalClose: $("assignmentModalClose"),
  assignmentForm: $("assignmentForm"),
  assignmentClassId: $("assignmentClassId"),
  assignmentDay: $("assignmentDay"),
  assignmentTime: $("assignmentTime"),
  classInfo: $("classInfo"),
  classInfoTitle: $("classInfoTitle"),
  classDay: $("classDay"),
  classTime: $("classTime"),
  classType: $("classType"),
  assignedTeacher: $("assignedTeacher"),
  assignmentNotes: $("assignmentNotes"),
  cancelAssignment: $("cancelAssignment"),
  removeAssignment: $("removeAssignment"),
  
  importClassesModal: $("importClassesModal"),
  importModalClose: $("importModalClose"),
  importClassesForm: $("importClassesForm"),
  classesFile: $("classesFile"),
  importPreview: $("importPreview"),
  previewContent: $("previewContent"),
  cancelImport: $("cancelImport"),
  importStatus: $("importStatus"),

  addClassBtn: $("addClassBtn"),
  addClassModal: $("addClassModal"),
  addClassModalClose: $("addClassModalClose"),
  addClassForm: $("addClassForm"),
  addClassName: $("addClassName"),
  addClassDay: $("addClassDay"),
  addClassTime: $("addClassTime"),
  cancelAddClass: $("cancelAddClass"),
  addClassStatus: $("addClassStatus"),

  editClassModal: $("editClassModal"),
  editClassModalClose: $("editClassModalClose"),
  editClassForm: $("editClassForm"),
  editClassId: $("editClassId"),
  editClassName: $("editClassName"),
  editClassDay: $("editClassDay"),
  editClassTime: $("editClassTime"),
  cancelEditClass: $("cancelEditClass"),
  editClassStatus: $("editClassStatus"),
  
  // Modal de asignación masiva
  bulkAssignModal: $("bulkAssignModal"),
  bulkAssignModalClose: $("bulkAssignModalClose"),
  bulkTeacherSelect: $("bulkTeacherSelect"),
  bulkPrevWeekBtn: $("bulkPrevWeekBtn"),
  bulkNextWeekBtn: $("bulkNextWeekBtn"),
  bulkCurrentWeekDisplay: $("bulkCurrentWeekDisplay"),
  bulkScheduleTableBody: $("bulkScheduleTableBody"),
  selectedTeacherName: $("selectedTeacherName"),
  selectedClassesCount: $("selectedClassesCount"),
  selectedClassesList: $("selectedClassesList"),
  bulkAssignExecute: $("bulkAssignExecute"),
  assignCountText: $("assignCountText"),
  bulkClearSelection: $("bulkClearSelection"),
  bulkAssignCancel: $("bulkAssignCancel"),
  
  rolesPanel: $("rolesPanel"),
  createUserForm: $("createUserForm"),
  createUserEmail: $("createUserEmail"),
  createUserTempPassword: $("createUserTempPassword"),
  createUserRole: $("createUserRole"),
  createUserStatus: $("createUserStatus"),
  roleForm: $("roleForm"),
  roleUserId: $("roleUserId"),
  roleValue: $("roleValue"),
  userList: $("userList"),
  // Perfil de usuario
  profileView: $("profileView"),
  profileForm: $("profileForm"),
  profileFirstName: $("profileFirstName"),
  profileLastName: $("profileLastName"),
  profileStatus: $("profileStatus"),
  profileAvatar: $("profileAvatar"),
  profileEmail: $("profileEmail"),
  profileRole: $("profileRole"),
  profileChangePasswordBtn: $("profileChangePasswordBtn"),
  passwordChangeModal: $("passwordChangeModal"),
  passwordChangeModalClose: $("passwordChangeModalClose"),
  passwordChangeModalForm: $("passwordChangeModalForm"),
  passwordChangeModalNew: $("passwordChangeModalNew"),
  passwordChangeModalConfirm: $("passwordChangeModalConfirm"),
  passwordChangeModalStatus: $("passwordChangeModalStatus"),
  mainShell: $("mainShell"),
  loginView: $("loginView"),
  menuButtons: Array.from(document.querySelectorAll(".menu-btn")),
  views: Array.from(document.querySelectorAll(".view")),
  // Acrobacias
  acroForm: $("acroForm"),
  acroName: $("acroName"),
  acroNameList: $("acroNameList"),
  acroPaymentMonth: $("acroPaymentMonth"),
  acroTariff: $("acroTariff"),
  acroPrice: $("acroPrice"),
  acroDiscount: $("acroDiscount"),
  acroDiscountReason: $("acroDiscountReason"),
  acroFinalPrice: $("acroFinalPrice"),
  acroPaid: $("acroPaid"),
  acroPaymentMethod: $("acroPaymentMethod"),
  acroModal: $("acroModal"),
  acroModalOpen: $("acroModalOpen"),
  acroModalClose: $("acroModalClose"),
  acroCsvModal: $("acroCsvModal"),
  acroCsvOpen: $("acroCsvOpen"),
  acroCsvClose: $("acroCsvClose"),
  acroCsvForm: $("acroCsvForm"),
  acroCsvFile: $("acroCsvFile"),
  acroCsvMonth: $("acroCsvMonth"),
  acroCsvStatus: $("acroCsvStatus"),
  downloadAcroTemplate: $("downloadAcroTemplate"),
  acroMonthSelect: $("acroMonthSelect"),
  acroListMonthSelect: $("acroListMonthSelect"),
  acroSummaryMonthLabel: $("acroSummaryMonthLabel"),
  acroSummaryActive: $("acroSummaryActive"),
  acroSummaryNew: $("acroSummaryNew"),
  acroSummaryTotal: $("acroSummaryTotal"),
  acroSearch: $("acroSearch"),
  acroSearchList: $("acroSearchList"),
  acroPaidFilter: $("acroPaidFilter"),
  acroSaveAllBtn: $("acroSaveAllBtn"),
  acroList: $("acroList"),
  acroListCount: $("acroListCount"),
  // AcroKids
  acroKidsForm: $("acroKidsForm"),
  acroKidsName: $("acroKidsName"),
  acroKidsNameList: $("acroKidsNameList"),
  acroKidsPaymentMonth: $("acroKidsPaymentMonth"),
  acroKidsTariff: $("acroKidsTariff"),
  acroKidsPrice: $("acroKidsPrice"),
  acroKidsDiscount: $("acroKidsDiscount"),
  acroKidsDiscountReason: $("acroKidsDiscountReason"),
  acroKidsFinalPrice: $("acroKidsFinalPrice"),
  acroKidsPaid: $("acroKidsPaid"),
  acroKidsPaymentMethod: $("acroKidsPaymentMethod"),
  acroKidsModal: $("acroKidsModal"),
  acroKidsModalOpen: $("acroKidsModalOpen"),
  acroKidsModalClose: $("acroKidsModalClose"),
  acroKidsCsvModal: $("acroKidsCsvModal"),
  acroKidsCsvOpen: $("acroKidsCsvOpen"),
  acroKidsCsvClose: $("acroKidsCsvClose"),
  acroKidsCsvForm: $("acroKidsCsvForm"),
  acroKidsCsvFile: $("acroKidsCsvFile"),
  acroKidsCsvMonth: $("acroKidsCsvMonth"),
  acroKidsCsvStatus: $("acroKidsCsvStatus"),
  downloadAcroKidsTemplate: $("downloadAcroKidsTemplate"),
  acroKidsMonthSelect: $("acroKidsMonthSelect"),
  acroKidsSummaryMonthLabel: $("acroKidsSummaryMonthLabel"),
  acroKidsListMonthSelect: $("acroKidsListMonthSelect"),
  acroKidsSummaryActive: $("acroKidsSummaryActive"),
  acroKidsSummaryNew: $("acroKidsSummaryNew"),
  acroKidsSummaryTotal: $("acroKidsSummaryTotal"),
  acroKidsSearch: $("acroKidsSearch"),
  acroKidsSearchList: $("acroKidsSearchList"),
  acroKidsPaidFilter: $("acroKidsPaidFilter"),
  acroKidsSaveAllBtn: $("acroKidsSaveAllBtn"),
  acroKidsList: $("acroKidsList"),
  acroKidsListCount: $("acroKidsListCount"),
  acroKidsCalendarOpen: $("acroKidsCalendarOpen"),
  acroKidsCalendarView: $("acroKidsCalendarView"),
  acroKidsCalendar: $("acroKidsCalendar"),
  acroKidsCalendarModal: $("acroKidsCalendarModal"),
  acroKidsCalendarCloseBtn: $("acroKidsCalendarCloseBtn"),
  acroKidsCalendarBackBtn: $("acroKidsCalendarBackBtn"),
  acroKidsCalendarTodayBtn: $("acroKidsCalendarTodayBtn"),
  acroKidsCalendarAddClassBtn: $("acroKidsCalendarAddClassBtn"),
  acroKidsCalendarAddClassModal: $("acroKidsCalendarAddClassModal"),
  acroKidsCalendarAddClassClose: $("acroKidsCalendarAddClassClose"),
  acroKidsCalendarAddClassForm: $("acroKidsCalendarAddClassForm"),
  acroKidsCalendarClassDay: $("acroKidsCalendarClassDay"),
  acroKidsCalendarClassTime: $("acroKidsCalendarClassTime"),
  acroKidsCalendarAddClassSubmit: $("acroKidsCalendarAddClassSubmit"),
  acroKidsCalendarSelectedDateLabel: $("acroKidsCalendarSelectedDateLabel"),
  acroKidsCalendarSelectedSlotLabel: $("acroKidsCalendarSelectedSlotLabel"),
  acroKidsCalendarChildName: $("acroKidsCalendarChildName"),
  acroKidsCalendarAddChildBtn: $("acroKidsCalendarAddChildBtn"),
  acroKidsCalendarHelp: $("acroKidsCalendarHelp"),
  acroKidsCalendarChildrenList: $("acroKidsCalendarChildrenList"),
  acroKidsCalendarSummaryBtn: $("acroKidsCalendarSummaryBtn"),
  acroKidsCalendarSummaryModal: $("acroKidsCalendarSummaryModal"),
  acroKidsCalendarSummaryCloseBtn: $("acroKidsCalendarSummaryCloseBtn"),
  acroKidsCalendarSummaryTableBody: $("acroKidsCalendarSummaryTableBody"),
  // Halterofilia
  halteForm: $("halteForm"),
  halteName: $("halteName"),
  halteNameList: $("halteNameList"),
  haltePaymentMonth: $("haltePaymentMonth"),
  halteTariff: $("halteTariff"),
  haltePrice: $("haltePrice"),
  halteDiscount: $("halteDiscount"),
  halteDiscountReason: $("halteDiscountReason"),
  halteFinalPrice: $("halteFinalPrice"),
  haltePaid: $("haltePaid"),
  haltePaymentMethod: $("haltePaymentMethod"),
  halteModal: $("halteModal"),
  halteModalOpen: $("halteModalOpen"),
  halteModalClose: $("halteModalClose"),
  halteCsvModal: $("halteCsvModal"),
  halteCsvOpen: $("halteCsvOpen"),
  halteCsvClose: $("halteCsvClose"),
  halteCsvForm: $("halteCsvForm"),
  halteCsvFile: $("halteCsvFile"),
  halteCsvMonth: $("halteCsvMonth"),
  halteCsvStatus: $("halteCsvStatus"),
  downloadHalteTemplate: $("downloadHalteTemplate"),
  halteMonthSelect: $("halteMonthSelect"),
  halteSummaryMonthLabel: $("halteSummaryMonthLabel"),
  halteListMonthSelect: $("halteListMonthSelect"),
  halteSummaryActive: $("halteSummaryActive"),
  halteSummaryNew: $("halteSummaryNew"),
  halteSummaryTotal: $("halteSummaryTotal"),
  halteSearch: $("halteSearch"),
  halteSearchList: $("halteSearchList"),
  haltePaidFilter: $("haltePaidFilter"),
  halteSaveAllBtn: $("halteSaveAllBtn"),
  halteList: $("halteList"),
  halteListCount: $("halteListCount"),
  // Telas
  telasForm: $("telasForm"),
  telasName: $("telasName"),
  telasNameList: $("telasNameList"),
  telasPaymentMonth: $("telasPaymentMonth"),
  telasTariff: $("telasTariff"),
  telasPrice: $("telasPrice"),
  telasDiscount: $("telasDiscount"),
  telasDiscountReason: $("telasDiscountReason"),
  telasFinalPrice: $("telasFinalPrice"),
  telasPaid: $("telasPaid"),
  telasPaymentMethod: $("telasPaymentMethod"),
  telasModal: $("telasModal"),
  telasModalOpen: $("telasModalOpen"),
  telasModalClose: $("telasModalClose"),
  telasCsvModal: $("telasCsvModal"),
  telasCsvOpen: $("telasCsvOpen"),
  telasCsvClose: $("telasCsvClose"),
  telasCsvForm: $("telasCsvForm"),
  telasCsvFile: $("telasCsvFile"),
  telasCsvMonth: $("telasCsvMonth"),
  telasCsvStatus: $("telasCsvStatus"),
  downloadTelasTemplate: $("downloadTelasTemplate"),
  telasMonthSelect: $("telasMonthSelect"),
  telasSummaryMonthLabel: $("telasSummaryMonthLabel"),
  telasListMonthSelect: $("telasListMonthSelect"),
  telasSummaryActive: $("telasSummaryActive"),
  telasSummaryNew: $("telasSummaryNew"),
  telasSummaryTotal: $("telasSummaryTotal"),
  telasSearch: $("telasSearch"),
  telasSearchList: $("telasSearchList"),
  telasPaidFilter: $("telasPaidFilter"),
  telasSaveAllBtn: $("telasSaveAllBtn"),
  telasList: $("telasList"),
  telasListCount: $("telasListCount"),
  // Cambio de contraseña inicial
  passwordChangeView: $("passwordChangeView"),
  passwordChangeForm: $("passwordChangeForm"),
  passwordChangeNew: $("passwordChangeNew"),
  passwordChangeConfirm: $("passwordChangeConfirm"),
  passwordChangeStatus: $("passwordChangeStatus"),
  nestPilatesBookingView: $("nestPilatesBookingView"),
  nestBarreBookingView: $("nestBarreBookingView"),
  // Mobile navigation
  mobileNav: $("mobileNav"),
  mobileNavButtons: Array.from(document.querySelectorAll(".mobile-nav-btn")),
  moreMenu: $("moreMenu"),
  moreMenuClose: $("moreMenuClose"),
  // Menu toggle and search
  menuOverlay: $("menuOverlay"),
  globalSearch: $("globalSearch"),
  searchBtn: $("searchBtn"),
};

// Caja
ui.cajaView = $("cajaView");
ui.cajaList = $("cajaList");
ui.cajaAddBtn = $("cajaAddBtn");
ui.cajaModal = $("cajaModal");
ui.cajaModalClose = $("cajaModalClose");
ui.cajaForm = $("cajaForm");
ui.cajaVentaFecha = $("cajaVentaFecha");
ui.cajaVentaObjeto = $("cajaVentaObjeto");
ui.cajaVentaObjetoOtro = $("cajaVentaObjetoOtro");
ui.cajaVentaObjetoOtroLabel = $("cajaVentaObjetoOtroLabel");
ui.cajaVentaPrecioUnitario = $("cajaVentaPrecioUnitario");
ui.cajaVentaPrecioUnitarioLabel = $("cajaVentaPrecioUnitarioLabel");
ui.cajaVentaCantidad = $("cajaVentaCantidad");
ui.cajaVentaImporte = $("cajaVentaImporte");
ui.cajaVentaMetodo = $("cajaVentaMetodo");
ui.cajaFilterPeriod = $("cajaPeriodFilter");
ui.cajaPeriodDate = $("cajaPeriodDate");
ui.cajaTodayBtn = $("cajaTodayBtn");
ui.cajaPeriodSelect = $("cajaPeriodSelect");
ui.cajaFilterItem = $("cajaObjectFilter");
ui.cajaSummaryList = $("cajaSummaryList");
ui.cajaSummaryTotalUnits = $("cajaSummaryTotalUnits");
ui.cajaSummaryTotalEuros = $("cajaSummaryTotalEuros");

// Inventario
ui.inventoryView = $("inventoryView");
ui.inventoryForm = $("inventoryForm");
ui.inventoryProduct = $("inventoryProduct");
ui.inventoryDate = $("inventoryDate");
ui.inventoryUnits = $("inventoryUnits");
ui.inventoryNote = $("inventoryNote");
ui.inventoryStatus = $("inventoryStatus");
ui.inventoryRefreshBtn = $("inventoryRefreshBtn");
ui.inventoryList = $("inventoryList");
ui.inventoryMovementsList = $("inventoryMovementsList");
ui.inventoryDeleteModal = $("inventoryDeleteModal");
ui.inventoryDeleteInfo = $("inventoryDeleteInfo");
ui.inventoryDeleteId = $("inventoryDeleteId");
ui.inventoryDeleteConfirm = $("inventoryDeleteConfirm");
ui.inventoryDeleteCancel = $("inventoryDeleteCancel");
ui.inventoryRemoveModal = $("inventoryRemoveModal");
ui.inventoryRemoveInfo = $("inventoryRemoveInfo");
ui.inventoryRemoveId = $("inventoryRemoveId");
ui.inventoryRemoveName = $("inventoryRemoveName");
ui.inventoryRemoveUnits = $("inventoryRemoveUnits");
ui.inventoryRemoveDate = $("inventoryRemoveDate");
ui.inventoryRemoveNote = $("inventoryRemoveNote");
ui.inventoryRemoveStatus = $("inventoryRemoveStatus");
ui.inventoryRemoveConfirm = $("inventoryRemoveConfirm");
ui.inventoryRemoveCancel = $("inventoryRemoveCancel");

// WodBuster
ui.wodBusterView = $("wodBusterView");
ui.wodBusterRefreshBtn = $("wodBusterRefreshBtn");
ui.wodBusterSyncExcelBtn = $("wodBusterSyncExcelBtn");
ui.wodBusterExcelBtn = $("wodBusterExcelBtn");
ui.addWodBusterUserBtn = $("addWodBusterUserBtn");
ui.wodBusterStatus = $("wodBusterStatus");
ui.wodBusterUsersList = $("wodBusterUsersList");
ui.wodBusterUsersCount = $("wodBusterUsersCount");
ui.wodBusterConfigModal = $("wodBusterConfigModal");
ui.wodBusterBaseUrl = $("wodBusterBaseUrl");
ui.wodBusterApiKey = $("wodBusterApiKey");
ui.wodBusterMonthSelect = $("wodBusterMonthSelect");
ui.wodBusterSummaryActive = $("wodBusterSummaryActive");
ui.wodBusterSummaryIncome = $("wodBusterSummaryIncome");
ui.wodBusterSummaryAverage = $("wodBusterSummaryAverage");
ui.wodBusterConfigSave = $("wodBusterConfigSave");
ui.wodBusterConfigCancel = $("wodBusterConfigCancel");

// Modal de usuario WodBuster
ui.wodBusterUserModal = $("wodBusterUserModal");
ui.wodBusterUserModalTitle = $("wodBusterUserModalTitle");
ui.wodBusterUserDocId = $("wodBusterUserDocId");
ui.wodBusterUserId = $("wodBusterUserId");
ui.wodBusterUserName = $("wodBusterUserName");
ui.wodBusterUserEmail = $("wodBusterUserEmail");
ui.wodBusterUserPhone = $("wodBusterUserPhone");
ui.wodBusterUserTariff = $("wodBusterUserTariff");
ui.wodBusterUserStatus = $("wodBusterUserStatus");
ui.wodBusterUserPaymentDate = $("wodBusterUserPaymentDate");
ui.wodBusterUserSaveBtn = $("wodBusterUserSaveBtn");
ui.wodBusterUserCancelBtn = $("wodBusterUserCancelBtn");
ui.wodBusterUserDeleteBtn = $("wodBusterUserDeleteBtn");

// Sincronización Excel
ui.excelFileInput = $("excelFileInput");
ui.syncExcelModal = $("syncExcelModal");
ui.syncProgressSection = $("syncProgressSection");
ui.syncProgressText = $("syncProgressText");
ui.syncResultSection = $("syncResultSection");
ui.syncTotalUsers = $("syncTotalUsers");
ui.syncPercentage = $("syncPercentage");
ui.syncSyncedUsers = $("syncSyncedUsers");
ui.syncUnsyncedUsers = $("syncUnsyncedUsers");
ui.syncColumnMapping = $("syncColumnMapping");
ui.syncUnsyncedList = $("syncUnsyncedList");
ui.syncUnsyncedListItems = $("syncUnsyncedListItems");
ui.syncDownloadReportBtn = $("syncDownloadReportBtn");
ui.syncCloseModalBtn = $("syncCloseModalBtn");

export function setAuthUI(currentUi, user, role, mustChangePassword) {
  if (user) {
    const pendingAccess = role === "PENDING";
    if (currentUi.logoutBtn) {
      currentUi.logoutBtn.disabled = false;
    }
    if (currentUi.rolesPanel) {
      currentUi.rolesPanel.classList.toggle("hidden", role !== "OWNER");
    }
    if (currentUi.loginView) {
      currentUi.loginView.classList.add("hidden");
    }
    // Si debe cambiar la contraseña, mostramos sólo la vista de cambio y ocultamos la app
    if (currentUi.passwordChangeView) {
      currentUi.passwordChangeView.classList.toggle("hidden", !mustChangePassword);
    }
    if (currentUi.mainShell) {
      currentUi.mainShell.classList.toggle("hidden", Boolean(mustChangePassword) || pendingAccess);
    }
    if (currentUi.pendingAccessView) {
      currentUi.pendingAccessView.classList.toggle("hidden", !pendingAccess);
    }
    if (currentUi.pendingAccessMessage && pendingAccess) {
      currentUi.pendingAccessMessage.textContent = "Esta cuenta no está vinculada a una ficha activa de alumna o a una ficha autorizada de profesora. Contacta con recepción para comprobar el correo.";
    }
  } else {
    if (currentUi.userBadge) {
      currentUi.userBadge.textContent = "Invitado";
    }
    if (currentUi.logoutBtn) {
      currentUi.logoutBtn.disabled = true;
    }
    if (currentUi.rolesPanel) {
      currentUi.rolesPanel.classList.add("hidden");
    }
    if (currentUi.passwordChangeView) {
      currentUi.passwordChangeView.classList.add("hidden");
    }
    if (currentUi.mainShell) {
      currentUi.mainShell.classList.add("hidden");
    }
    if (currentUi.loginView) {
      currentUi.loginView.classList.remove("hidden");
    }
  }
}

export function setActiveView(viewId, currentUi) {
  currentUi.views.forEach((view) => {
    view.classList.toggle("hidden", view.id !== viewId);
  });
  currentUi.menuButtons.forEach((button) => {
    button.classList.toggle("active", button.dataset.view === viewId);
  });
}

export function updateMenuVisibility(currentUi, role, profile = {}) {
  // Definir qué secciones puede ver cada rol
  const visibleSections = {
    OWNER: ["contabilidad", "usuarios", "equipo", "admin"],
    RECEPTION: ["contabilidad", "usuarios", "equipo"],
    COACH: ["contabilidad", "usuarios", "equipo"],
    TEAM_LEADER: ["contabilidad", "usuarios", "equipo"],
    NEST_STUDENT: ["usuarios"],
    NEST_INSTRUCTOR: ["usuarios"],
  };

  // Vistas específicas que solo puede ver OWNER dentro de Contabilidad
  const ownerOnlyViews = [
    "summaryView",
    "financeView",
    "monthlyDetailView",
    "paymentsView", 
    "expensesView",
    "employeePaymentsView"
  ];

  // Vistas que pueden ver OWNER y TEAM_LEADER
  const teamLeaderViews = [
    "classesView"
  ];

  const sectionsToShow = visibleSections[role] || [];

  // Ocultar/mostrar secciones completas del menú
  const menuSections = document.querySelectorAll(".menu-section");
  menuSections.forEach((section) => {
    const sectionName = section.dataset.section;
    const shouldHide = !sectionsToShow.includes(sectionName);
    section.classList.toggle("hidden", shouldHide);
  });

  // Ocultar/mostrar vistas correspondientes
  currentUi.views.forEach((view) => {
    const viewId = view.id;
    
    // profileView siempre visible
    if (viewId === "profileView") {
      return;
    }
    
    // Determinar a qué sección pertenece cada vista
    const viewToSection = {
      // Contabilidad
      "summaryView": "contabilidad",
      "financeView": "contabilidad",
      "monthlyDetailView": "contabilidad",
      "paymentsView": "contabilidad",
      "expensesView": "contabilidad",
      "cajaView": "contabilidad",
      "inventoryView": "contabilidad",
      "ordersView": "contabilidad",
      "employeePaymentsView": "contabilidad",
      // Usuarios
      "athletesView": "usuarios",
      "acroView": "usuarios",
      // Equipo
      "checkinsView": "equipo",
      "vacationsView": "equipo",
      "trainingsView": "equipo",
      "classesView": "equipo",
      // Admin
      "rolesView": "admin"
    };
    
    const sectionForView = viewToSection[viewId];
    if (sectionForView) {
      const shouldHide = !sectionsToShow.includes(sectionForView);
      view.classList.toggle("hidden", shouldHide);
    }
    
    // Ocultar vistas específicas de OWNER
    if (ownerOnlyViews.includes(viewId) && role !== "OWNER") {
      view.classList.add("hidden");
    }

    // Ocultar vistas que solo pueden ver OWNER y TEAM_LEADER
    if (teamLeaderViews.includes(viewId) && role !== "OWNER" && role !== "TEAM_LEADER") {
      view.classList.add("hidden");
    }
  });
  
  // También ocultar botones de menú para vistas específicas de OWNER
  currentUi.menuButtons.forEach((button) => {
    button.classList.remove("hidden");
    const viewId = button.dataset.view;
    if (ownerOnlyViews.includes(viewId) && role !== "OWNER") {
      button.classList.add("hidden");
    }

    // Ocultar botones de menú que solo pueden ver OWNER y TEAM_LEADER
    if (teamLeaderViews.includes(viewId) && role !== "OWNER" && role !== "TEAM_LEADER") {
      button.classList.add("hidden");
    }
  });

  // Mobile shortcuts must obey the same section/role restrictions as desktop.
  // Nested booking families are handled separately below, as before.
  const mobileViewSections = {
    summaryView: "contabilidad", monthlyDetailView: "contabilidad", financeView: "contabilidad",
    paymentsView: "contabilidad", expensesView: "contabilidad",
    cajaView: "contabilidad", inventoryView: "contabilidad",
    ordersView: "contabilidad", employeePaymentsView: "contabilidad",
    athletesView: "usuarios", acroView: "usuarios", acroKidsView: "usuarios",
    halteView: "usuarios", telasView: "usuarios", singleClassesView: "usuarios",
    pilatesView: "usuarios", wodBusterView: "usuarios",
    checkinsView: "equipo", vacationsView: "equipo", trainingsView: "equipo",
    classesView: "equipo", rolesView: "admin"
  };
  const mobileButtons = [
    ...currentUi.mobileNavButtons,
    ...document.querySelectorAll("#moreMenu [data-view]")
  ];
  mobileButtons.forEach((button) => {
    const viewId = button.dataset.view;
    if (viewId === "moreView" || viewId === "profileView") {
      button.classList.remove("hidden");
      return;
    }
    const section = mobileViewSections[viewId];
    const allowed = sectionsToShow.includes(section)
      && (!ownerOnlyViews.includes(viewId) || role === "OWNER")
      && (!teamLeaderViews.includes(viewId) || role === "OWNER" || role === "TEAM_LEADER");
    button.classList.toggle("hidden", !allowed);
  });

  if (role === "NEST_STUDENT" || role === "NEST_INSTRUCTOR") {
    const families = Array.isArray(profile.nestFamilies)
      ? profile.nestFamilies
      : ["pilates", "barre"];
    const allowedViews = new Set(["nestPilatesBookingView", "nestBarreBookingView"]);
    currentUi.menuButtons.forEach((button) => {
      const viewId = button.dataset.view;
      const family = viewId === "nestPilatesBookingView" ? "pilates" : viewId === "nestBarreBookingView" ? "barre" : null;
      button.classList.toggle("hidden", !family || !families.includes(family));
    });
    currentUi.mobileNavButtons.forEach((button) => {
      const viewId = button.dataset.view;
      const family = viewId === "nestPilatesBookingView" ? "pilates" : viewId === "nestBarreBookingView" ? "barre" : null;
      button.classList.toggle("hidden", viewId !== "moreView" && (!family || !families.includes(family)));
    });
    document.querySelectorAll("#moreMenu [data-view]").forEach((button) => {
      const family = button.dataset.view === "nestPilatesBookingView" ? "pilates" : button.dataset.view === "nestBarreBookingView" ? "barre" : null;
      button.classList.toggle("hidden", !family || !families.includes(family));
    });
    currentUi.views.forEach((view) => {
      if (view.id === "profileView") return;
      view.classList.toggle("hidden", !allowedViews.has(view.id));
    });
    menuSections.forEach((section) => section.classList.toggle("hidden", section.dataset.section !== "usuarios"));
    const usersMenu = document.querySelector('[data-content="usuarios"]');
    const usersToggle = document.querySelector('[data-toggle="usuarios"]');
    usersMenu?.classList.add("expanded");
    usersToggle?.classList.add("expanded");
  }
}

