import { Response } from 'express';
import { AuthRequest } from '../middlewares/auth';
import { prisma } from '../utils/prisma';
import { createSystemNotification } from './notifications.controller';

const notifyStudentGatePass = (studentId: string, title: string, message: string, type = 'GATEPASS') => {
  Promise.resolve().then(async () => {
    const student = await prisma.student.findUnique({
      where: { id: studentId },
      select: { userId: true },
    });
    if (!student?.userId) return;
    await createSystemNotification({
      userId: student.userId,
      title,
      message,
      type,
      link: '/hostel',
    });
  }).catch(() => {});
};

const canActAsWarden = async (req: AuthRequest, hostelId: string): Promise<boolean> => {
  const user = req.user;
  if (!user) return false;
  const role = String(user.role || '').toUpperCase();
  if (role === 'SUPER_ADMIN' || role === 'ADMIN') return true;
  if (role === 'TEACHER' && user.id) {
    const hostel = await prisma.hostel.findFirst({
      where: { id: hostelId, warden: { userId: user.id } },
      select: { id: true },
    });
    return Boolean(hostel);
  }
  return false;
};

/**
 * Request gate pass (Student)
 */
export const requestGatePass = async (req: AuthRequest, res: Response) => {
  try {
    const { studentId, hostelId, passType, fromDate, toDate, fromTime, toTime, reason, destination } = req.body;

    // Validate required fields
    if (!studentId || !hostelId || !passType || !fromDate || !toDate || !reason) {
      return res.status(400).json({
        success: false,
        message: 'All required fields must be provided'
      });
    }

    // Check if student is allocated to hostel
    const allocation = await prisma.hostelAllocation.findFirst({
      where: {
        studentId,
        hostelId,
        status: 'ACTIVE'
      }
    });

    if (!allocation) {
      return res.status(400).json({
        success: false,
        message: 'Student is not allocated to this hostel'
      });
    }

    // Create gate pass request
    const gatePass = await prisma.hostelGatePass.create({
      data: {
        studentId,
        hostelId,
        passType,
        fromDate: new Date(fromDate),
        toDate: new Date(toDate),
        fromTime: fromTime || '00:00',
        toTime: toTime || '23:59',
        reason,
        destination: destination || '',
        status: 'PENDING',
        parentApproval: 'PENDING',
        wardenApproval: 'PENDING'
      },
      include: {
        student: {
          select: {
            id: true,
            rollNo: true,
            user: {
              select: {
                name: true,
                phone: true
              }
            }
          }
        },
        hostel: {
          select: {
            name: true
          }
        }
      }
    });

    res.status(201).json({
      success: true,
      message: 'Gate pass request submitted successfully',
      data: gatePass
    });
  } catch (error: any) {
    console.error('Error requesting gate pass:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to request gate pass',
      error: error.message
    });
  }
};

/**
 * Get all gate pass requests with filters
 */
export const getAllGatePasses = async (req: AuthRequest, res: Response) => {
  try {
    const { status, studentId, hostelId } = req.query;

    const whereClause: any = {};

    if (status) whereClause.status = status;
    if (studentId) whereClause.studentId = studentId;
    if (hostelId) whereClause.hostelId = hostelId;

    const gatePasses = await prisma.hostelGatePass.findMany({
      where: whereClause,
      include: {
        student: {
          select: {
            id: true,
            rollNo: true,
            user: {
              select: {
                name: true,
                phone: true
              }
            },
            class: {
              select: {
                name: true,
                section: true
              }
            }
          }
        },
        hostel: {
          select: {
            name: true
          }
        }
      },
      orderBy: {
        createdAt: 'desc'
      }
    });

    res.json({
      success: true,
      data: gatePasses
    });
  } catch (error: any) {
    console.error('Error fetching gate passes:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch gate passes',
      error: error.message
    });
  }
};

/**
 * Get gate pass by ID
 */
export const getGatePassById = async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;

    const gatePass = await prisma.hostelGatePass.findUnique({
      where: { id },
      include: {
        student: {
          select: {
            id: true,
            rollNo: true,
            user: {
              select: {
                name: true,
                phone: true,
                email: true
              }
            },
            class: {
              select: {
                name: true,
                section: true
              }
            }
          }
        },
        hostel: {
          select: {
            name: true
          }
        }
      }
    });

    if (!gatePass) {
      return res.status(404).json({
        success: false,
        message: 'Gate pass not found'
      });
    }

    res.json({
      success: true,
      data: gatePass
    });
  } catch (error: any) {
    console.error('Error fetching gate pass:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch gate pass',
      error: error.message
    });
  }
};

/**
 * Approve gate pass by warden
 */
export const approveGatePassByWarden = async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;

    const gatePass = await prisma.hostelGatePass.findUnique({
      where: { id }
    });

    if (!gatePass) {
      return res.status(404).json({
        success: false,
        message: 'Gate pass not found'
      });
    }

    const allowed = await canActAsWarden(req, gatePass.hostelId);
    if (!allowed) {
      return res.status(403).json({
        success: false,
        message: 'Only admins or the assigned hostel warden can approve gate passes'
      });
    }

    const updated = await prisma.hostelGatePass.update({
      where: { id },
      data: {
        wardenApproval: 'APPROVED',
        wardenApprovedAt: new Date(),
        status: gatePass.parentApproval === 'APPROVED' ? 'APPROVED' : 'PENDING'
      }
    });

    notifyStudentGatePass(
      gatePass.studentId,
      'Hostel Outpass Approved by Warden',
      gatePass.parentApproval === 'APPROVED'
        ? 'Your hostel outpass is fully approved. You may exit at the gate.'
        : 'Warden approved your outpass. Waiting for parent approval.',
    );

    res.json({
      success: true,
      message: 'Gate pass approved by warden',
      data: updated
    });
  } catch (error: any) {
    console.error('Error approving gate pass:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to approve gate pass',
      error: error.message
    });
  }
};

/**
 * Approve gate pass by parent
 */
export const approveGatePassByParent = async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;

    const gatePass = await prisma.hostelGatePass.findUnique({
      where: { id }
    });

    if (!gatePass) {
      return res.status(404).json({
        success: false,
        message: 'Gate pass not found'
      });
    }

    const updated = await prisma.hostelGatePass.update({
      where: { id },
      data: {
        parentApproval: 'APPROVED',
        parentApprovedAt: new Date(),
        status: gatePass.wardenApproval === 'APPROVED' ? 'APPROVED' : 'PENDING'
      }
    });

    res.json({
      success: true,
      message: 'Gate pass approved by parent',
      data: updated
    });
  } catch (error: any) {
    console.error('Error approving gate pass:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to approve gate pass',
      error: error.message
    });
  }
};

/**
 * Reject gate pass
 */
export const rejectGatePass = async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;
    const { rejectionReason } = req.body;

    if (!rejectionReason) {
      return res.status(400).json({
        success: false,
        message: 'Rejection reason is required'
      });
    }

    const existing = await prisma.hostelGatePass.findUnique({ where: { id } });
    if (!existing) {
      return res.status(404).json({
        success: false,
        message: 'Gate pass not found'
      });
    }

    const allowed = await canActAsWarden(req, existing.hostelId);
    if (!allowed) {
      return res.status(403).json({
        success: false,
        message: 'Only admins or the assigned hostel warden can reject gate passes'
      });
    }

    const updated = await prisma.hostelGatePass.update({
      where: { id },
      data: {
        status: 'REJECTED',
        rejectionReason
      }
    });

    notifyStudentGatePass(
      existing.studentId,
      'Hostel Outpass Rejected',
      `Your hostel outpass request was rejected. Reason: ${rejectionReason}`,
    );

    res.json({
      success: true,
      message: 'Gate pass rejected',
      data: updated
    });
  } catch (error: any) {
    console.error('Error rejecting gate pass:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to reject gate pass',
      error: error.message
    });
  }
};

/**
 * Mark exit (Security)
 */
export const markExit = async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;

    const gatePass = await prisma.hostelGatePass.findUnique({
      where: { id }
    });

    if (!gatePass) {
      return res.status(404).json({
        success: false,
        message: 'Gate pass not found'
      });
    }

    if (gatePass.status !== 'APPROVED') {
      return res.status(400).json({
        success: false,
        message: 'Gate pass must be approved before exit'
      });
    }

    const updated = await prisma.hostelGatePass.update({
      where: { id },
      data: {
        actualOutTime: new Date(),
        status: 'ACTIVE'
      }
    });

    notifyStudentGatePass(
      gatePass.studentId,
      'Hostel Exit Alert',
      `Student exited the hostel campus at ${new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}${gatePass.destination ? ` (To: ${gatePass.destination})` : ''}.`,
    );

    res.json({
      success: true,
      message: 'Exit recorded successfully',
      data: updated
    });
  } catch (error: any) {
    console.error('Error marking exit:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to mark exit',
      error: error.message
    });
  }
};

/**
 * Mark entry (Security)
 */
export const markEntry = async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;

    const gatePass = await prisma.hostelGatePass.findUnique({
      where: { id }
    });

    if (!gatePass) {
      return res.status(404).json({
        success: false,
        message: 'Gate pass not found'
      });
    }

    if (!gatePass.actualOutTime) {
      return res.status(400).json({
        success: false,
        message: 'Student has not exited yet'
      });
    }

    const updated = await prisma.hostelGatePass.update({
      where: { id },
      data: {
        actualInTime: new Date(),
        status: 'COMPLETED'
      }
    });

    notifyStudentGatePass(
      gatePass.studentId,
      'Hostel Return Alert',
      `Student safely returned to the hostel campus at ${new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}.`,
    );

    res.json({
      success: true,
      message: 'Entry recorded successfully',
      data: updated
    });
  } catch (error: any) {
    console.error('Error marking entry:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to mark entry',
      error: error.message
    });
  }
};

/**
 * Get active gate passes (students who are out)
 */
export const getActiveGatePasses = async (req: AuthRequest, res: Response) => {
  try {
    const { hostelId } = req.query;

    const whereClause: any = {
      status: 'ACTIVE'
    };

    if (hostelId) whereClause.hostelId = hostelId;

    const activePasses = await prisma.hostelGatePass.findMany({
      where: whereClause,
      include: {
        student: {
          select: {
            id: true,
            rollNo: true,
            user: {
              select: {
                name: true,
                phone: true
              }
            },
            class: {
              select: {
                name: true,
                section: true
              }
            }
          }
        },
        hostel: {
          select: {
            name: true
          }
        }
      },
      orderBy: {
        actualOutTime: 'desc'
      }
    });

    res.json({
      success: true,
      data: activePasses,
      count: activePasses.length
    });
  } catch (error: any) {
    console.error('Error fetching active gate passes:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch active gate passes',
      error: error.message
    });
  }
};

/**
 * Get student's gate pass history
 */
export const getStudentGatePassHistory = async (req: AuthRequest, res: Response) => {
  try {
    const { studentId } = req.params;

    const history = await prisma.hostelGatePass.findMany({
      where: {
        studentId
      },
      orderBy: {
        createdAt: 'desc'
      }
    });

    // Calculate statistics
    const total = history.length;
    const approved = history.filter(gp => gp.status === 'APPROVED' || gp.status === 'ACTIVE' || gp.status === 'COMPLETED').length;
    const rejected = history.filter(gp => gp.status === 'REJECTED').length;
    const pending = history.filter(gp => gp.status === 'PENDING').length;

    res.json({
      success: true,
      data: {
        history,
        statistics: {
          total,
          approved,
          rejected,
          pending
        }
      }
    });
  } catch (error: any) {
    console.error('Error fetching gate pass history:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch gate pass history',
      error: error.message
    });
  }
};

/**
 * Cancel gate pass (Student - only if pending)
 */
export const cancelGatePass = async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;

    const gatePass = await prisma.hostelGatePass.findUnique({
      where: { id }
    });

    if (!gatePass) {
      return res.status(404).json({
        success: false,
        message: 'Gate pass not found'
      });
    }

    if (gatePass.status !== 'PENDING') {
      return res.status(400).json({
        success: false,
        message: 'Only pending gate passes can be cancelled'
      });
    }

    await prisma.hostelGatePass.delete({
      where: { id }
    });

    res.json({
      success: true,
      message: 'Gate pass cancelled successfully'
    });
  } catch (error: any) {
    console.error('Error cancelling gate pass:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to cancel gate pass',
      error: error.message
    });
  }
};
