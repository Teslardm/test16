import { useState, useMemo, useEffect } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { type TelegramUser, type Statistics, type ValidationRequest } from "@shared/schema";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { Users, CheckCircle2, DollarSign, TrendingUp, LogOut, Send, Image as ImageIcon, Trash2, ChevronLeft, ChevronRight, Filter } from "lucide-react";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useLocation } from "wouter";

export default function Dashboard() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const [selectedUser, setSelectedUser] = useState<TelegramUser | null>(null);
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const [imageType, setImageType] = useState<'account' | 'deposit' | null>(null);
  const [showMassDM, setShowMassDM] = useState(false);
  const [massMessage, setMassMessage] = useState("");
  const [massDMType, setMassDMType] = useState<'text' | 'photo' | 'video'>('text');
  const [massFileUrl, setMassFileUrl] = useState("");
  const [massCaption, setMassCaption] = useState("");
  const [massButtonText, setMassButtonText] = useState("");
  const [massButtonUrl, setMassButtonUrl] = useState("");
  const [showCustomMessage, setShowCustomMessage] = useState(false);
  const [customMessage, setCustomMessage] = useState("");
  const [userFilter, setUserFilter] = useState<'all' | 'with_screenshot'>('all');
  const [currentPage, setCurrentPage] = useState(1);
  const usersPerPage = 100;

  // Fetch statistics
  const { data: stats } = useQuery<Statistics>({
    queryKey: ["/api/admin/statistics"],
  });

  // Fetch users
  const { data: users = [], isLoading } = useQuery<TelegramUser[]>({
    queryKey: ["/api/admin/users"],
  });

  // Validation mutation
  const validationMutation = useMutation({
    mutationFn: async (data: ValidationRequest) => {
      return apiRequest("POST", "/api/admin/validate", data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/users"] });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/statistics"] });
      setSelectedImage(null);
      setImageType(null);
      toast({
        title: "Success",
        description: "Validation completed",
      });
    },
  });

  // Mass DM mutation
  const massDMMutation = useMutation({
    mutationFn: async (data: { 
      messageType: string; 
      text?: string; 
      fileUrl?: string;
      caption?: string;
      buttonText?: string;
      buttonUrl?: string;
    }) => {
      return apiRequest("POST", "/api/admin/mass-dm", data);
    },
    onSuccess: (response: any) => {
      setShowMassDM(false);
      setMassMessage("");
      queryClient.invalidateQueries({ queryKey: ["/api/admin/statistics"] });
      toast({
        title: "Mass DM Sent",
        description: `Sent to ${response.success} users (${response.failed} failed)`,
      });
    },
  });

  // Delete user mutation
  const deleteUserMutation = useMutation({
    mutationFn: async (chatId: number) => {
      return apiRequest("DELETE", `/api/admin/users/${chatId}`, {});
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/users"] });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/statistics"] });
      toast({
        title: "User Deleted",
        description: "User has been removed from the database",
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to delete user",
        variant: "destructive",
      });
    },
  });

  // Clean failed DMs mutation
  const cleanFailedDMsMutation = useMutation({
    mutationFn: async () => {
      return apiRequest("POST", "/api/admin/clean-failed-dms", {});
    },
    onSuccess: (response: any) => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/users"] });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/statistics"] });
      toast({
        title: "Nettoyage terminé",
        description: `${response.deletedCount} utilisateurs supprimés`,
      });
    },
    onError: () => {
      toast({
        title: "Erreur",
        description: "Échec du nettoyage des DMs échoués",
        variant: "destructive",
      });
    },
  });

  // Custom message mutation
  const customMessageMutation = useMutation({
    mutationFn: async (data: { chatId: number; message: string }) => {
      return apiRequest("POST", "/api/admin/custom-message", data);
    },
    onSuccess: () => {
      setShowCustomMessage(false);
      setCustomMessage("");
      setSelectedImage(null);
      setImageType(null);
      toast({
        title: "Message envoyé",
        description: "Le message personnalisé a été envoyé à l'utilisateur",
      });
    },
    onError: () => {
      toast({
        title: "Erreur",
        description: "Échec de l'envoi du message",
        variant: "destructive",
      });
    },
  });

  const handleLogout = async () => {
    await apiRequest("POST", "/api/admin/logout", {});
    setLocation("/admin");
  };

  const handleValidation = (action: 'approve' | 'reject', type: 'account' | 'deposit') => {
    if (!selectedUser) return;
    
    validationMutation.mutate({
      chatId: selectedUser.chatId,
      action,
      type,
    });
  };

  const handleSendCustomMessage = () => {
    if (!selectedUser) return;
    
    if (!customMessage.trim()) {
      toast({
        variant: "destructive",
        title: "Erreur",
        description: "Veuillez entrer un message",
      });
      return;
    }
    
    customMessageMutation.mutate({
      chatId: selectedUser.chatId,
      message: customMessage,
    });
  };

  const handleOpenCustomMessage = () => {
    setShowCustomMessage(true);
  };

  const handleSendMassDM = () => {
    // Validation
    if (massDMType === 'text' && !massMessage.trim()) {
      toast({
        variant: "destructive",
        title: "Error",
        description: "Please enter a message",
      });
      return;
    }
    
    if ((massDMType === 'photo' || massDMType === 'video') && !massFileUrl.trim()) {
      toast({
        variant: "destructive",
        title: "Error",
        description: "Please enter file URL",
      });
      return;
    }

    massDMMutation.mutate({
      messageType: massDMType,
      text: massDMType === 'text' ? massMessage : undefined,
      fileUrl: massDMType !== 'text' ? massFileUrl : undefined,
      caption: massDMType !== 'text' ? massCaption : undefined,
      buttonText: massButtonText || undefined,
      buttonUrl: massButtonUrl || undefined,
    });
  };

  const getStepBadge = (step: number) => {
    const stepLabels = [
      "New User",
      "Account Created",
      "Screenshot Submitted",
      "Deposit Required",
      "Deposit Submitted",
      "VIP Access"
    ];
    return stepLabels[step] || "Unknown";
  };

  // Filter and paginate users
  const filteredAndPaginatedUsers = useMemo(() => {
    let filtered = users;
    
    // Apply filter
    if (userFilter === 'with_screenshot') {
      filtered = users.filter(user => user.captureAccount !== null || user.captureDeposit !== null);
    }
    
    // Calculate pagination
    const totalPages = Math.ceil(filtered.length / usersPerPage);
    const startIndex = (currentPage - 1) * usersPerPage;
    const endIndex = startIndex + usersPerPage;
    const paginatedUsers = filtered.slice(startIndex, endIndex);
    
    return {
      users: paginatedUsers,
      totalUsers: filtered.length,
      totalPages,
      hasNextPage: currentPage < totalPages,
      hasPrevPage: currentPage > 1
    };
  }, [users, userFilter, currentPage]);

  // Clamp current page to valid range when filter or users change
  useEffect(() => {
    const totalPages = filteredAndPaginatedUsers.totalPages;
    
    // Reset to page 1 when filtered results are empty
    if (totalPages === 0 && currentPage !== 1) {
      setCurrentPage(1);
    }
    // Clamp to last page if current page exceeds total pages
    else if (totalPages > 0 && currentPage > totalPages) {
      setCurrentPage(totalPages);
    }
    // Reset to page 1 if somehow on an invalid page
    else if (currentPage < 1 && totalPages > 0) {
      setCurrentPage(1);
    }
  }, [filteredAndPaginatedUsers.totalPages, userFilter, users.length, currentPage]);

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b bg-card">
        <div className="max-w-7xl mx-auto px-8 py-4 flex items-center justify-between">
          <h1 className="text-2xl font-bold">Zhoolo Signal Bot Admin</h1>
          <Button
            data-testid="button-logout"
            variant="outline"
            size="sm"
            onClick={handleLogout}
          >
            <LogOut className="w-4 h-4 mr-2" />
            Logout
          </Button>
        </div>
      </header>

      <main className="max-w-7xl mx-auto p-8">
        {/* Statistics Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Users</CardTitle>
              <Users className="w-4 h-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-4xl font-bold" data-testid="text-total-users">
                {stats?.totalUsers || 0}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Validated Accounts</CardTitle>
              <CheckCircle2 className="w-4 h-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-4xl font-bold text-primary" data-testid="text-validated-accounts">
                {stats?.validatedAccounts || 0}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Validated Deposits</CardTitle>
              <DollarSign className="w-4 h-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-4xl font-bold text-primary" data-testid="text-validated-deposits">
                {stats?.validatedDeposits || 0}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Success Rate</CardTitle>
              <TrendingUp className="w-4 h-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-4xl font-bold" data-testid="text-success-rate">
                {stats?.successRate || 0}%
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Mass DM Section */}
        <div className="mb-6 flex flex-wrap items-start gap-4">
          <Button
            data-testid="button-mass-dm"
            onClick={() => setShowMassDM(true)}
            className="w-full md:w-auto"
          >
            <Send className="w-4 h-4 mr-2" />
            Send Mass DM
          </Button>
          
          {/* Mass DM Report Card */}
          {stats?.lastMassDM && (
            <Card className="flex-1 min-w-[300px]">
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-medium">Dernier Mass DM</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="flex items-center justify-between gap-4">
                  <div className="flex items-center gap-4">
                    <div className="text-center">
                      <div className="text-2xl font-bold text-primary" data-testid="text-mass-dm-success">
                        {stats.lastMassDM.success}
                      </div>
                      <div className="text-xs text-muted-foreground">Succès</div>
                    </div>
                    <div className="text-center">
                      <div className="text-2xl font-bold text-destructive" data-testid="text-mass-dm-failed">
                        {stats.lastMassDM.failed}
                      </div>
                      <div className="text-xs text-muted-foreground">Échecs</div>
                    </div>
                  </div>
                  {stats.lastMassDM.failed > 0 && (
                    <Button
                      data-testid="button-clean-failed-dms"
                      variant="destructive"
                      size="sm"
                      onClick={() => {
                        if (confirm(`Supprimer ${stats.lastMassDM?.failed} utilisateurs qui n'ont pas reçu le mass DM ?`)) {
                          cleanFailedDMsMutation.mutate();
                        }
                      }}
                      disabled={cleanFailedDMsMutation.isPending}
                    >
                      <Trash2 className="w-3 h-3 mr-2" />
                      Clean Failed DMs
                    </Button>
                  )}
                </div>
                <div className="text-xs text-muted-foreground">
                  {new Date(stats.lastMassDM.timestamp).toLocaleString()}
                </div>
              </CardContent>
            </Card>
          )}
        </div>

        {/* Users Table */}
        <Card>
          <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-4 space-y-0 pb-4">
            <CardTitle>User Management</CardTitle>
            <div className="flex items-center gap-2">
              <Filter className="w-4 h-4 text-muted-foreground" />
              <Select value={userFilter} onValueChange={(value: 'all' | 'with_screenshot') => {
                setUserFilter(value);
                setCurrentPage(1);
              }}>
                <SelectTrigger className="w-[200px]" data-testid="select-user-filter">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Tous les utilisateurs</SelectItem>
                  <SelectItem value="with_screenshot">Avec screenshot</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="text-center py-8 text-muted-foreground">Loading users...</div>
            ) : filteredAndPaginatedUsers.totalUsers === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                {userFilter === 'with_screenshot' ? 'Aucun utilisateur avec screenshot' : 'No users yet'}
              </div>
            ) : (
              <>
                <div className="mb-4 text-sm text-muted-foreground">
                  Affichage de {((currentPage - 1) * usersPerPage) + 1} à {Math.min(currentPage * usersPerPage, filteredAndPaginatedUsers.totalUsers)} sur {filteredAndPaginatedUsers.totalUsers} utilisateurs
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead>
                      <tr className="border-b">
                        <th className="text-left py-4 px-4 font-medium">Username</th>
                        <th className="text-left py-4 px-4 font-medium">Telegram ID</th>
                        <th className="text-left py-4 px-4 font-medium">Step</th>
                        <th className="text-left py-4 px-4 font-medium">Account</th>
                        <th className="text-left py-4 px-4 font-medium">Deposit</th>
                        <th className="text-left py-4 px-4 font-medium">Registered</th>
                        <th className="text-left py-4 px-4 font-medium">Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredAndPaginatedUsers.users.map((user) => (
                      <tr key={user.chatId} className="border-b hover-elevate">
                        <td className="py-4 px-4">
                          <span className="font-medium" data-testid={`text-username-${user.chatId}`}>
                            @{user.username || 'unknown'}
                          </span>
                        </td>
                        <td className="py-4 px-4">
                          <span className="font-mono text-sm">{user.chatId}</span>
                        </td>
                        <td className="py-4 px-4">
                          <Badge variant="outline" data-testid={`badge-step-${user.chatId}`}>
                            {getStepBadge(user.step)}
                          </Badge>
                        </td>
                        <td className="py-4 px-4">
                          {user.captureAccount ? (
                            <div className="flex items-center gap-2">
                              <Button
                                data-testid={`button-view-account-${user.chatId}`}
                                variant="outline"
                                size="sm"
                                onClick={() => {
                                  setSelectedUser(user);
                                  setSelectedImage(user.captureAccount);
                                  setImageType('account');
                                }}
                              >
                                <ImageIcon className="w-3 h-3 mr-1" />
                                View
                              </Button>
                              {user.validatedAccount ? (
                                <Badge variant="default" className="bg-primary">Validated</Badge>
                              ) : (
                                <Badge variant="outline">Pending</Badge>
                              )}
                            </div>
                          ) : (
                            <span className="text-sm text-muted-foreground">No screenshot</span>
                          )}
                        </td>
                        <td className="py-4 px-4">
                          {user.captureDeposit ? (
                            <div className="flex items-center gap-2">
                              <Button
                                data-testid={`button-view-deposit-${user.chatId}`}
                                variant="outline"
                                size="sm"
                                onClick={() => {
                                  setSelectedUser(user);
                                  setSelectedImage(user.captureDeposit);
                                  setImageType('deposit');
                                }}
                              >
                                <ImageIcon className="w-3 h-3 mr-1" />
                                View
                              </Button>
                              {user.validatedDeposit ? (
                                <Badge variant="default" className="bg-primary">Validated</Badge>
                              ) : (
                                <Badge variant="outline">Pending</Badge>
                              )}
                            </div>
                          ) : (
                            <span className="text-sm text-muted-foreground">No screenshot</span>
                          )}
                        </td>
                        <td className="py-4 px-4">
                          <span className="text-xs text-muted-foreground">
                            {new Date(user.registeredAt).toLocaleDateString()}
                          </span>
                        </td>
                        <td className="py-4 px-4">
                          <Button
                            data-testid={`button-delete-${user.chatId}`}
                            variant="destructive"
                            size="sm"
                            onClick={() => {
                              if (confirm(`Are you sure you want to delete @${user.username}?`)) {
                                deleteUserMutation.mutate(user.chatId);
                              }
                            }}
                          >
                            <Trash2 className="w-3 h-3" />
                          </Button>
                        </td>
                      </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                
                {/* Pagination Controls */}
                {filteredAndPaginatedUsers.totalPages > 1 && (
                  <div className="flex items-center justify-between mt-6 gap-4">
                    <Button
                      data-testid="button-prev-page"
                      variant="outline"
                      size="sm"
                      onClick={() => setCurrentPage(currentPage - 1)}
                      disabled={!filteredAndPaginatedUsers.hasPrevPage}
                    >
                      <ChevronLeft className="w-4 h-4 mr-1" />
                      Précédent
                    </Button>
                    <div className="text-sm text-muted-foreground">
                      Page {currentPage} sur {filteredAndPaginatedUsers.totalPages}
                    </div>
                    <Button
                      data-testid="button-next-page"
                      variant="outline"
                      size="sm"
                      onClick={() => setCurrentPage(currentPage + 1)}
                      disabled={!filteredAndPaginatedUsers.hasNextPage}
                    >
                      Suivant
                      <ChevronRight className="w-4 h-4 ml-1" />
                    </Button>
                  </div>
                )}
              </>
            )}
          </CardContent>
        </Card>
      </main>

      {/* Screenshot Validation Modal */}
      <Dialog open={selectedImage !== null} onOpenChange={() => {
        setSelectedImage(null);
        setImageType(null);
      }}>
        <DialogContent className="max-w-4xl">
          <DialogHeader>
            <DialogTitle>
              {imageType === 'account' ? 'Account Screenshot' : 'Deposit Screenshot'}
            </DialogTitle>
            <DialogDescription>
              User: @{selectedUser?.username || 'unknown'} (ID: {selectedUser?.chatId})
            </DialogDescription>
          </DialogHeader>
          <div className="flex items-center justify-center bg-muted rounded-lg p-4 min-h-[400px]">
            {selectedImage && (
              <img
                src={`/api/telegram/image/${selectedImage}`}
                alt="Screenshot"
                className="max-h-[500px] object-contain rounded-md"
              />
            )}
          </div>
          <DialogFooter className="gap-2">
            <Button
              data-testid="button-reject-screenshot"
              variant="destructive"
              onClick={() => imageType && handleValidation('reject', imageType)}
              disabled={validationMutation.isPending}
            >
              Reject
            </Button>
            <Button
              data-testid="button-custom-message"
              variant="outline"
              onClick={handleOpenCustomMessage}
              disabled={validationMutation.isPending}
            >
              <Send className="w-4 h-4 mr-2" />
              Réponse personnalisée
            </Button>
            <Button
              data-testid="button-approve-screenshot"
              onClick={() => imageType && handleValidation('approve', imageType)}
              disabled={validationMutation.isPending}
            >
              Validate
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Mass DM Modal */}
      <Dialog open={showMassDM} onOpenChange={setShowMassDM}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Send Mass DM</DialogTitle>
            <DialogDescription>
              Send a message, photo, or video to all registered users
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            {/* Message Type */}
            <div>
              <Label htmlFor="mass-dm-type">Type</Label>
              <Select value={massDMType} onValueChange={(value: 'text' | 'photo' | 'video') => setMassDMType(value)}>
                <SelectTrigger className="mt-2">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="text">Text</SelectItem>
                  <SelectItem value="photo">Photo</SelectItem>
                  <SelectItem value="video">Video</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Text Message */}
            {massDMType === 'text' && (
              <div>
                <Label htmlFor="mass-message">Message</Label>
                <Textarea
                  id="mass-message"
                  data-testid="input-mass-message"
                  placeholder="Enter your message..."
                  value={massMessage}
                  onChange={(e) => setMassMessage(e.target.value)}
                  rows={6}
                  className="mt-2"
                />
              </div>
            )}

            {/* Photo/Video URL */}
            {(massDMType === 'photo' || massDMType === 'video') && (
              <>
                <div>
                  <Label htmlFor="mass-file-url">{massDMType === 'photo' ? 'Photo URL' : 'Video URL'}</Label>
                  <Input
                    id="mass-file-url"
                    placeholder={`Enter ${massDMType} URL...`}
                    value={massFileUrl}
                    onChange={(e) => setMassFileUrl(e.target.value)}
                    className="mt-2"
                  />
                </div>
                <div>
                  <Label htmlFor="mass-caption">Caption (Optional)</Label>
                  <Textarea
                    id="mass-caption"
                    placeholder="Enter caption..."
                    value={massCaption}
                    onChange={(e) => setMassCaption(e.target.value)}
                    rows={4}
                    className="mt-2"
                  />
                </div>
              </>
            )}

            {/* Inline Button */}
            <div className="border-t pt-4">
              <h4 className="text-sm font-medium mb-3">Inline Button (Optional)</h4>
              <div className="space-y-3">
                <div>
                  <Label htmlFor="mass-button-text">Button Text</Label>
                  <Input
                    id="mass-button-text"
                    placeholder="e.g., Register ✅"
                    value={massButtonText}
                    onChange={(e) => setMassButtonText(e.target.value)}
                    className="mt-2"
                  />
                </div>
                <div>
                  <Label htmlFor="mass-button-url">Button URL</Label>
                  <Input
                    id="mass-button-url"
                    placeholder="e.g., https://example.com"
                    value={massButtonUrl}
                    onChange={(e) => setMassButtonUrl(e.target.value)}
                    className="mt-2"
                  />
                </div>
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setShowMassDM(false)}
            >
              Cancel
            </Button>
            <Button
              data-testid="button-send-mass-dm"
              onClick={handleSendMassDM}
              disabled={massDMMutation.isPending}
            >
              {massDMMutation.isPending ? "Sending..." : "Send to All"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Custom Message Modal */}
      <Dialog open={showCustomMessage} onOpenChange={setShowCustomMessage}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Envoyer un message personnalisé</DialogTitle>
            <DialogDescription>
              Utilisateur: @{selectedUser?.username || 'unknown'} (ID: {selectedUser?.chatId})
            </DialogDescription>
          </DialogHeader>
          <div>
            <Label htmlFor="custom-message">Message</Label>
            <Textarea
              id="custom-message"
              data-testid="input-custom-message"
              placeholder="Écrivez votre message personnalisé..."
              value={customMessage}
              onChange={(e) => setCustomMessage(e.target.value)}
              rows={8}
              className="mt-2"
            />
          </div>
          <DialogFooter className="gap-2">
            <Button
              variant="outline"
              onClick={() => {
                setShowCustomMessage(false);
                setCustomMessage("");
              }}
            >
              Annuler
            </Button>
            <Button
              data-testid="button-send-custom-message"
              onClick={handleSendCustomMessage}
              disabled={customMessageMutation.isPending}
            >
              {customMessageMutation.isPending ? "Envoi..." : "Envoyer"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
